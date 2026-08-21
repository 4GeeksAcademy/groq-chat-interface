# groq-chat-interface

Interfaz simple de chat para Groq con backend en Node.js + Express.

## Requisitos

- Node.js 18 o superior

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

## Seguridad

- Nunca subas .env al repositorio.
- .gitignore ya incluye .env para evitar exponer credenciales.