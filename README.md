# groq-chat-interface

Interfaz de chat en React para Groq con backend en Node.js + Express.

La interfaz conserva y envía el historial completo de la conversación. Después de cada respuesta muestra los tokens de entrada, salida y totales, además de la latencia y la velocidad de generación en tokens por segundo.

## Requisitos

- Node.js 18 o superior
- Conexión a internet para cargar React desde `unpkg.com`

## Configuracion

1. Instala dependencias:

	npm install

2. Crea tu archivo de entorno local:

	cp .env.example .env

3. Abre .env y coloca tu clave:

	GROQ_API_KEY=tu_clave_real

Opcionalmente puedes cambiar:

- PORT (por defecto 3000)
- GROQ_MODEL (por defecto llama-3.1-8b-instant)
- GROQ_FALLBACK_MODELS (lista separada por coma, por ejemplo llama-3.3-70b-versatile)

## Ejecutar

Modo desarrollo:

npm run dev

Modo normal:

npm start

Luego abre en el navegador:

http://localhost:3000

El endpoint `POST /api/chat` recibe un objeto con `messages`, un array de mensajes `{ role, content }`, y devuelve la respuesta junto con `usage` y `performance`.

## Seguridad

- Nunca subas .env al repositorio.
- .gitignore ya incluye .env para evitar exponer credenciales.