const express = require('express');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;
const model = process.env.GROQ_MODEL || 'llama-3.1-8b-instant';
const fallbackModels = (process.env.GROQ_FALLBACK_MODELS || 'llama-3.3-70b-versatile')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);
const preferredAutoModels = [
  'llama-3.1-8b-instant',
  'llama-3.3-70b-versatile',
  'mixtral-8x7b-32768',
  'gemma2-9b-it'
];

const parseJsonSafe = (raw) => {
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

const requestCompletion = async (apiKey, activeModel, userMessage) => {
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      model: activeModel,
      messages: [
        {
          role: 'system',
          content: 'Eres un asistente util y claro.'
        },
        {
          role: 'user',
          content: userMessage
        }
      ],
      temperature: 0.7
    })
  });

  const raw = await response.text();
  const data = parseJsonSafe(raw);

  return { response, data };
};

const fetchAccountModels = async (apiKey) => {
  const response = await fetch('https://api.groq.com/openai/v1/models', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    }
  });

  const raw = await response.text();
  const data = parseJsonSafe(raw);

  if (!response.ok) {
    return [];
  }

  const ids = Array.isArray(data?.data)
    ? data.data.map((item) => item?.id).filter((id) => typeof id === 'string' && id.trim())
    : [];

  return ids;
};

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.post('/api/chat', async (req, res) => {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: 'GROQ_API_KEY no configurada en .env' });
  }

  const userMessage = req.body?.message;
  if (!userMessage || typeof userMessage !== 'string') {
    return res.status(400).json({ error: 'El campo message es requerido' });
  }

  const modelsToTry = [model, ...fallbackModels.filter((item) => item !== model)];
  const triedModels = new Set();

  const tryModels = async (candidateModels) => {
    for (const activeModel of candidateModels) {
      if (triedModels.has(activeModel)) {
        continue;
      }

      triedModels.add(activeModel);
      const { response, data } = await requestCompletion(apiKey, activeModel, userMessage);

      if (response.ok) {
        const assistantMessage = data?.choices?.[0]?.message?.content?.trim();

        if (!assistantMessage) {
          return {
            handled: true,
            response: res.status(502).json({ error: 'Respuesta vacia desde Groq' })
          };
        }

        return {
          handled: true,
          response: res.json({ reply: assistantMessage, model: activeModel })
        };
      }

      const apiError = data?.error?.message || 'Error en la API de Groq';
      const modelNotFound = /does not exist|not found|not have access/i.test(apiError);
      const notChatModel = /does not support chat completions|not support chat/i.test(apiError);
      const termsRequired = /requires terms acceptance|accept the terms/i.test(apiError);

      if (!modelNotFound && !notChatModel && !termsRequired) {
        return {
          handled: true,
          response: res.status(response.status).json({ error: apiError })
        };
      }
    }

    return { handled: false };
  };

  try {
    const directTry = await tryModels(modelsToTry);
    if (directTry.handled) {
      return directTry.response;
    }

    const accountModels = await fetchAccountModels(apiKey);
    const prioritized = [
      ...preferredAutoModels.filter((item) => accountModels.includes(item)),
      ...accountModels.filter((item) => !preferredAutoModels.includes(item))
    ];

    const autoTry = await tryModels(prioritized);
    if (autoTry.handled) {
      return autoTry.response;
    }

    const sample = accountModels.slice(0, 8).join(', ');

    return res.status(400).json({
      error: sample
        ? `No se pudo usar un modelo de chat. Modelos detectados en tu cuenta: ${sample}`
        : 'No se pudo usar un modelo de chat. Ajusta GROQ_MODEL en .env con uno disponible para tu cuenta.'
    });
  } catch (error) {
    return res.status(500).json({ error: 'No se pudo conectar con Groq' });
  }
});

app.listen(port, () => {
  console.log(`Servidor listo en http://localhost:${port}`);
});
