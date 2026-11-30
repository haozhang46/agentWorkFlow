# Dify Chat Desk

Chat frontend for published **Dify** Chatflows and Agents. Pick a workflow manually, stream replies in a Create UI–style chat surface, and keep workflow editing inside the Dify console.

## Stack

- **Dify** — agent / chatflow backend (Docker)
- **Create UI** (`npx @create-ui/cli create` + `init`) — design system / chat primitives
- **Next.js + TypeScript + Tailwind v4** — app shell and API proxy
- **Docker Compose** — chat app container + official Dify stack bootstrap

> Create UI Pro chat blocks (`prompt-input`, `chat-message`, …) need `createui login`. This repo ships compatible chat components built on the free Create UI primitives (`button`, `select`, `textarea`, `avatar`, `badge`).

## Quick start (UI only)

```bash
cp .env.example .env
cp config/workflows.example.json config/workflows.json   # already present with sample mocks
npm install
npm run dev
```

Open [http://127.0.0.1:3847](http://127.0.0.1:3847). Without API keys the desk streams **sample data** so you can exercise the UI.

## Connect a real Dify app

1. Bootstrap and start Dify:

```bash
npm run dify:setup
npm run dify:up
```

2. Finish install at `http://localhost/install`, configure a model provider, publish a **Chatflow** or **Agent**.
3. Create an app API key in Dify.
4. Put it in `config/workflows.json`:

```json
[
  {
    "id": "support",
    "name": "Customer Support",
    "description": "Ticket triage chatflow",
    "mode": "chatflow",
    "apiKey": "app-xxxxxxxx"
  }
]
```

5. Point the chat app at Dify:

```bash
# .env
DIFY_API_BASE_URL=http://127.0.0.1/v1
DIFY_CONSOLE_URL=http://127.0.0.1
```

6. Restart `npm run dev` (or `npm run chat:up`).

Workflow **editing** stays in Dify. This UI only **selects** a configured workflow and chats with it.

## Docker (chat app)

```bash
cp .env.example .env
npm run chat:up
```

The chat container listens on port **3847** and reads `config/workflows.json`.

## API routes

| Route | Purpose |
| --- | --- |
| `GET /api/workflows` | Public workflow list (no API keys) |
| `POST /api/chat` | Proxies streaming chat to Dify (or mock SSE) |

API keys never leave the server.

## Project layout

```
app/                  Next.js app + API routes
components/chat/      Chat conversation, message, prompt, workflow picker
components/ui/        Create UI primitives
config/workflows.json Workflow catalog (id, name, mode, apiKey)
docker-compose.yml    Chat service
scripts/setup-dify.sh Clones official Dify docker stack into docker/dify
```
