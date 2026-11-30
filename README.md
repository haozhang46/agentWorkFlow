# agentWorkFlow

Dify workflow chat desk, scaffolded with **[create-dddfe](https://github.com/haozhang46/dddfe)** (`demo` template) + shadcn-style `@dddfe` base components.

## Stack

- **create-dddfe** — React + Vite + TypeScript DDD layers
- **shadcn / `@dddfe` registry** — `components.json` + `src/presentation/components/base`
- **Dify** — Chatflow / Agent backend (edit graphs in Dify; this app only selects + chats)
- Docker / portable Windows scripts optional

## Develop

```bash
pnpm install
pnpm dev          # http://127.0.0.1:3847
```

Home route is the chat desk. Demo order/admin routes remain under `/orders/:id` and `/admin` (auth required).

## Dify

1. Put App API keys in `config/workflows.json`
2. Set `DIFY_API_BASE_URL` / `DIFY_CONSOLE_URL` in `.env` (Dify Cloud defaults work)
3. LLM secrets stay in the Dify console — not in this frontend

Without keys the UI streams sample replies.

## Docker

```bash
docker compose up -d --build
```

## Windows without Docker Desktop

Use Dify Cloud in the browser, or `portable-windows/start.bat` if you add the portable helper from docs (downloads a local Node zip; no system install).

## Split Dify on small VPS

See [`deploy/dify-split/README.md`](./deploy/dify-split/README.md): Postgres/Redis on one host, Dify API/worker/web on another (for ~2G boxes after stopping other containers).
