const form = document.getElementById('chat-form');
const input = document.getElementById('message-input');
const messages = document.getElementById('messages');
const sendBtn = document.getElementById('send-btn');

const addMessage = (text, role) => {
  const bubble = document.createElement('article');
  bubble.className = `msg ${role}`;
  bubble.textContent = text;
  messages.appendChild(bubble);
  messages.scrollTop = messages.scrollHeight;
};

const parseResponseBody = async (response) => {
  const raw = await response.text();

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    return { raw };
  }
};

addMessage('Listo para chatear. Escribe tu primer mensaje.', 'system');

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const text = input.value.trim();
  if (!text) return;

  addMessage(text, 'user');
  input.value = '';
  sendBtn.disabled = true;

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ message: text })
    });

    const data = await parseResponseBody(response);

    if (!response.ok) {
      throw new Error(
        data?.error ||
          'El servidor devolvio una respuesta invalida. Verifica que este corriendo con npm start o npm run dev.'
      );
    }

    if (!data?.reply) {
      throw new Error('Respuesta vacia del backend');
    }

    addMessage(data.reply, 'assistant');
  } catch (error) {
    addMessage(`Error: ${error.message}`, 'system');
  } finally {
    sendBtn.disabled = false;
    input.focus();
  }
});
