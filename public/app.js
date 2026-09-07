const { createElement: h, useEffect, useRef, useState } = React;
const { createRoot } = ReactDOM;

const parseResponseBody = async (response) => {
  const raw = await response.text();
  if (!raw) return null;

  try {
    return JSON.parse(raw);
  } catch {
    return { raw };
  }
};

const Metric = ({ label, value }) => h(
  'div',
  { className: 'metric' },
  h('span', null, label),
  h('strong', null, value)
);

const App = () => {
  const [history, setHistory] = useState([]);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState('Listo para chatear. Escribe tu primer mensaje.');
  const [metrics, setMetrics] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, status]);

  const submit = async (event) => {
    event.preventDefault();
    const text = input.trim();
    if (!text || isSending) return;

    const nextHistory = [...history, { role: 'user', content: text }];
    setHistory(nextHistory);
    setInput('');
    setStatus('Pensando...');
    setIsSending(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextHistory })
      });
      const data = await parseResponseBody(response);
      if (!response.ok) throw new Error(data?.error || 'Respuesta invalida del servidor');
      if (!data?.reply) throw new Error('Respuesta vacia del backend');

      setHistory([...nextHistory, { role: 'assistant', content: data.reply }]);
      setMetrics({ ...data.usage, ...data.performance, model: data.model });
      setStatus('');
    } catch (error) {
      setStatus(`Error: ${error.message}`);
    } finally {
      setIsSending(false);
    }
  };

  return h('main', { className: 'app' },
    h('header', { className: 'hero' },
      h('div', null,
        h('h1', null, 'Groq Chat'),
        h('p', null, 'Conversacion con contexto completo y metricas en tiempo real.')
      ),
      metrics && h('aside', { className: 'metrics', 'aria-label': 'Metricas de la ultima respuesta' },
        h(Metric, { label: 'Entrada', value: metrics.promptTokens }),
        h(Metric, { label: 'Salida', value: metrics.completionTokens }),
        h(Metric, { label: 'Total', value: metrics.totalTokens }),
        h(Metric, { label: 'Latencia', value: `${metrics.latencyMs} ms` }),
        h(Metric, { label: 'Velocidad', value: `${metrics.tokensPerSecond} tok/s` })
      )
    ),
    h('section', { className: 'messages', 'aria-live': 'polite' },
      history.length === 0 && h('article', { className: 'msg system' }, 'Listo para chatear. Escribe tu primer mensaje.'),
      ...history.map((message, index) => h(
        'article',
        { className: `msg ${message.role}`, key: `${message.role}-${index}` },
        message.content
      )),
      status && history.length > 0 && h('article', { className: 'msg system' }, status),
      h('div', { ref: endRef })
    ),
    h('form', { id: 'chat-form', className: 'composer', onSubmit: submit },
      h('textarea', {
        id: 'message-input',
        value: input,
        onChange: (event) => setInput(event.target.value),
        placeholder: 'Escribe tu mensaje...',
        rows: 3,
        required: true,
        disabled: isSending
      }),
      h('button', { id: 'send-btn', type: 'submit', disabled: isSending }, isSending ? 'Enviando...' : 'Enviar')
    )
  );
};

createRoot(document.getElementById('root')).render(h(App));
