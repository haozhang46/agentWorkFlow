# agentWorkFlow

Dify workflow chat desk, scaffolded with **[create-dddfe](https://github.com/haozhang46/dddfe)** (`demo` template) + shadcn-style `@dddfe` base components.

## Stack

- **create-dddfe** — React + Vite + TypeScript DDD layers
- **shadcn / `@dddfe` registry** — `components.json` + `src/presentation/components/base`
- **Dify** — Chatflow / Agent backend (edit graphs in Dify; this app only selects + chats)
- Docker for the chat FE; optional private deploy submodule for self-hosted Dify

## Develop

```bash
pnpm install
pnpm dev          # http://127.0.0.1:3847
```

Home route is the Dify chat desk (`/` and `/chat`). Template order/admin/auth demo routes were removed.

## Dify

1. Put App API keys in `config/workflows.json`（勿提交真实 key；可用本地未跟踪文件）
2. Set `DIFY_API_BASE_URL` / `DIFY_CONSOLE_URL` in `.env`（Dify Cloud 或自建）
3. LLM secrets stay in the Dify console — not in this frontend

Without keys the UI streams sample replies.

## Docker（聊天台 FE）

```bash
docker compose up -d --build
# 默认 http://127.0.0.1:3847
```

`Dockerfile` 多阶段构建；`docker-compose.yml` 通过环境变量注入 Dify 地址，**不含主机私密信息**。

## Linear → AI 代码工厂（设计）

Story → Task → 派给任意 AI Agent 写代码 → 回写 Task 状态的做法见  
[`docs/linear-agent-code-factory.md`](./docs/linear-agent-code-factory.md)（Linear 为真相源；Agent 可插拔，不绑 Cursor）。

## 私有部署 / CD

自建 Dify、主机清单与 CD 细节在 **私有 submodule** `deploy/`（需授权）。说明见 [`docs/cd.md`](./docs/cd.md)。

```bash
git submodule update --init --remote deploy
```

公开克隆者可忽略 submodule，只用 Dify Cloud + 本地 `pnpm` / 通用 Docker。

## Windows without Docker Desktop

`portable-windows/start.bat`（首次下载便携 Node，无需系统安装）。
