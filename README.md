# Dify Chat Desk

Chat frontend for published **Dify** Chatflows and Agents. Pick a workflow, stream replies; edit graphs in Dify.

## 没有 Docker / Node / Python 怎么跑（Windows）

本机**装不了**完整自建 Dify（它依赖 Docker）。可以这样做：

### 方案 A（推荐）：托管，零本机服务

1. 在 Cursor 里确认 **Publish**（`dify-chat-desk`）  
2. LLM / workflow 用 [Dify Cloud](https://cloud.dify.ai)  
3. 在 Dify 配模型 API Key → 发布应用 → 把 **App API Key** 配进托管应用的 secrets / `DIFY_WORKFLOWS_JSON`

本机只开浏览器。

### 方案 B：便携启动（免安装，但仍要能上网）

不安装 Node/Python/Docker，用仓库自带脚本**临时下载**官方 Node 压缩包到 `portable-windows\runtime\`：

1. 双击 `portable-windows\start.bat`  
2. 第一次会下载 Node、安装依赖、构建（几分钟）  
3. 打开 [http://127.0.0.1:3847](http://127.0.0.1:3847)

接真实模型（用 **Dify Cloud**，不要本机 Docker）：

```env
DIFY_API_BASE_URL=https://api.dify.ai/v1
DIFY_CONSOLE_URL=https://cloud.dify.ai
```

并在 `config\workflows.json` 填入 Dify 应用的 `apiKey`。  
**LLM Secret 只配在 Dify Cloud → Settings → Model Provider。**

### 方案 C：有 Docker Desktop 时

见下文「Docker」；可自建 Dify。

---

## Docker（可选）

```bat
start-windows.bat
```

或：

```bat
copy .env.example .env
docker compose up -d --build
```

自建 Dify：`scripts\setup-dify.ps1` 后 `cd docker\dify\docker && docker compose up -d`。

## 开发机（已装 Node 时）

```bash
cp .env.example .env
npm install
npm run dev
```

## 配置要点

| 你要配的 | 配哪里 |
| --- | --- |
| OpenAI / 其他 **LLM API Key** | **Dify** 控制台 Model Provider |
| Chatflow/Agent 的 **App API Key** | `config/workflows.json` 或 `DIFY_WORKFLOWS_JSON` |
| Dify 地址 | `.env` → `DIFY_API_BASE_URL` |

前端**不需要**直接配 LLM secret。

## API

| Route | Purpose |
| --- | --- |
| `GET /api/workflows` | 工作流列表（不含密钥） |
| `POST /api/chat` | 代理 Dify 流式聊天（或 mock） |
