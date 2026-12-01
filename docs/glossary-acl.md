# 词表、防腐层与 oxlint

上游模型翻译放在 `src/infrastructure/acl/`。端口和 Domain 只说本上下文的语言。

## 规则（由 oxlint 强制）

| 不要做的事                                                                           | Oxlint                  |
| ------------------------------------------------------------------------------------ | ----------------------- |
| Domain / Application / Presentation import `src/infrastructure/acl/`                 | `ddd/acl-boundary`      |
| Domain / Application 出现上游 snake_case 字段（如 `conversation_id`、`pay_channel`） | `ddd/no-upstream-shape` |
| Infrastructure 裸 `fetch` / HTTP 不进 `RequestQueue.enqueue`                         | `ddd/request-via-queue` |

相关分层边界仍由 `ddd/application-boundary`、`ddd/domain-purity`、`ddd/infrastructure-boundary` 覆盖。

## 本仓库词表（chat）

| 词         | 字段              | 含义                                    |
| ---------- | ----------------- | --------------------------------------- |
| 工作流摘要 | `WorkflowSummary` | 可聊的 Dify app                         |
| 会话线程   | `ChatThread`      | 当前 workflow + 消息列表                |
| 会话 id    | `conversationId`  | 本上下文字段；上游是 `conversation_id`  |
| 流式事件   | `ChatStreamEvent` | 端口语言；由 `difyAcl` 从 SSE JSON 译出 |

## 上游词（不得进入 Domain / Application）

| 上游                                       | 本上下文          | 翻译                 |
| ------------------------------------------ | ----------------- | -------------------- |
| `conversation_id`                          | `conversationId`  | `difySseToChatEvent` |
| Dify SSE `event` / `answer` / `data.title` | 同名或嵌套 `data` | 原样进端口事件       |

上游类型只活在 `src/infrastructure/acl/difyAcl.ts`（`DifySsePayload`）。

## 防腐层用法

- Chat SSE：`HttpDifyChatGateway` → `enqueueSseJson` → `difySseToChatEvent` → 端口 `ChatStreamEvent`。
- 不要在 use case / 页面里解析 `conversation_id`。
- 不要把 ViewModel 当成防腐层。ViewModel 是给 UI 的投影。

```mermaid
flowchart LR
  dify["Dify /api/chat SSE\nconversation_id"]
  subgraph ctx["本限界上下文"]
    acl["infrastructure/acl/difyAcl"]
    ports["application ports\nChatStreamEvent"]
    domain["domain/chat"]
    ui["presentation ChatPage"]
  end
  dify --> acl
  acl --> ports
  ports --> domain
  ui --> ports
```
