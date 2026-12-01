# Linear → AI 代码工厂：Story → Task → Code → 状态闭环

> 目标：用 **Linear 当 Story/Task 真相源**，用一层 **很薄的编排** 触发任意 AI Agent 写代码，再把结果回写 Task 状态。  
> Agent 可以是 Cursor Cloud Agent、Claude Code、Devin、自建 Agent SDK、或其他——**编排不绑死某一家**。

本文是 **怎么做** 的设计与落地指南，不是实现代码。实现时可按文末「最小切片」开工。

---

## 1. 你要的闭环（一句话）

```text
提 Story → 拆成 Task → Task 进入「可开工」状态
  → 编排层派给某个 AI Agent → Agent 开 PR / 交产物
  → 编排层根据结果改 Task 状态 → Story 进度滚动 → 下一个 Task
```

**不要**再造一套 Jira。看板用 Linear；你们只造：**状态机 + 队列 + Agent Adapter**。

---

## 2. 三种做法（先选型）

| 方案 | 做法 | 优点 | 缺点 | 何时用 |
|------|------|------|------|--------|
| **A. 全现成（Cursor 专用）** | Linear + Cursor Automations / 指派 Cursor | 几乎零开发 | **绑死 Cursor**；难换 Claude Code / 自建 | 团队只跑 Cursor |
| **B. Linear + 薄编排（推荐）** | Linear webhook → 自建 Orchestrator → 多 Agent Adapter | 看板现成；Agent 可插拔；可控审计/重试 | 要写一小段服务 | **要换 Agent / 要工厂感** ← 本文 |
| **C. 自建 Task 库** | 自己做看板 + 编排 + Agent | 完全可控 | 成本高，重复造 Linear | 有强合规/多租户再考虑 |

**选定 B。** Linear 管人与进度；Orchestrator 管「谁写、何时写、写完怎么改状态」。

---

## 3. 目标架构

```text
┌─────────────┐   webhook / API    ┌──────────────────┐
│   Linear    │ ─────────────────► │   Orchestrator   │
│ Story/Task  │ ◄───────────────── │ 状态机 · 队列    │
│ Cycle/状态  │   更新状态/评论     │ 幂等 · 审计日志  │
└─────────────┘                    └────────┬─────────┘
                                            │
                     ┌──────────────────────┼──────────────────────┐
                     ▼                      ▼                      ▼
              ┌────────────┐         ┌────────────┐         ┌────────────┐
              │ Adapter:   │         │ Adapter:   │         │ Adapter:   │
              │ Cursor     │         │ Claude     │         │ Custom     │
              │ Cloud Agent│         │ Code / CLI │         │ Agent SDK  │
              └─────┬──────┘         └─────┬──────┘         └─────┬──────┘
                    │                      │                      │
                    └──────────────────────┼──────────────────────┘
                                           ▼
                                    Git repo + PR
                              （GitHub / GitLab / Origin）
```

### 组件职责（务必划清）

| 组件 | 负责 | 不负责 |
|------|------|--------|
| **Linear** | Story/Task、状态、Cycle、人可见进度、评论 | 怎么调模型、怎么跑测试 |
| **Orchestrator** | 听状态变化、入队、选 Adapter、超时/重试、回写 Linear、记 run 日志 | 具体写业务代码 |
| **Agent Adapter** | 把「标准化 Job」翻译成该 Agent 的 API/CLI；上报进度与产物 URL | 看板规则、全局排队策略 |
| **Repo + CI** | 代码、PR、`pnpm verify` 等质量门 | 业务优先级 |

本仓库已有的 SOP（`AGENT.md`、`poteto-mode`、`pnpm verify`）挂在 **Agent 侧 / 仓库侧**，不塞进 Linear。

---

## 4. Linear 侧怎么建模

### 4.1 Issue 层级

- **Story（父 Issue）**：用户价值 / 验收标准；一般 **不直接** 派给 Agent。
- **Task（子 Issue）**：可独立开工的最小切片（一个 PR 量级）；**编排只消费 Task**。

约定字段（Label 或自定义字段均可）：

| 字段 | 用途 | 示例 |
|------|------|------|
| `agent` | 选用哪个 Adapter | `cursor` / `claude-code` / `custom` |
| `repo` | 目标仓库 | `org/agentWorkFlow` |
| `base_branch` | 基线分支 | `main` |
| `job_kind` | 任务类型 | `implement` / `fix` / `plan-only` |
| `run_id` | 最近一次工厂 run（回写） | `run_01H…` |

### 4.2 推荐状态机（Task）

名字可按团队改；**语义不要改乱**。

```text
Backlog
  → Ready for Agent      ← 人（或拆单 Agent）点「可开工」；编排只盯这个迁移
  → Agent Running        ← Orchestrator 已派单；防重复触发
  → In Review            ← 已有 PR；等人 / CI
  → Done                 ← PR 合入或验收通过
  → Agent Failed         ← 可重试：退回 Ready for Agent 或人工接管
  → Blocked              ← 缺信息；Agent 在评论里提问后停住
```

**Story 状态**可更粗：`In Progress`（有子 Task 在跑）→ `Done`（子 Task 全 Done）。可用 Linear 父级滚动或 Orchestrator 在子 Task 完成时刷新父 Issue。

### 4.3 谁触发「开工」

推荐 **人把 Task 拖到 `Ready for Agent`**（或 triage 规则自动拖），而不是「一创建就写代码」——避免半成品 Story 直接烧 token。

可选加强：

- 仅当 Label 含 `ai-ok` 才派单；
- 仅当描述里有 `## Acceptance` 段落才派单；
- `job_kind=plan-only` 时只评论方案，不改代码。

---

## 5. Orchestrator：最小该有什么

不必上巨型平台。一个小服务（Node / Python 均可）即可。

### 5.1 输入

Linear **Issue status changed** webhook（或轮询 API，webhook 优先）：

- 过滤：`to_state == Ready for Agent`
- 校验：是 Task（有 parent Story）、必填字段齐全、未在跑

### 5.2 标准化 Job（所有 Adapter 共用）

```json
{
  "run_id": "run_01HX…",
  "linear_task_id": "TASK-123",
  "linear_task_url": "https://linear.app/…",
  "story_id": "STOR-9",
  "title": "…",
  "description": "…（含验收标准）",
  "repo": "org/agentWorkFlow",
  "base_branch": "main",
  "agent": "claude-code",
  "job_kind": "implement",
  "callback_url": "https://orchestrator.example/runs/run_01HX…/events"
}
```

**原则**：Linear 的细节在编排层消化完；Adapter 只看见 Job。

### 5.3 输出事件（Adapter → Orchestrator）

| 事件 | 编排动作 |
|------|----------|
| `started` | Task → `Agent Running`；评论「已派给 X」 |
| `needs_input` | Task → `Blocked`；把问题贴到 Linear 评论 |
| `pr_opened` | 评论 PR 链接；Task → `In Review` |
| `succeeded` | 若策略是「有 PR 即成功」→ `In Review`；若「合并才算」则等 Git webhook |
| `failed` | Task → `Agent Failed`；评论错误摘要；可配置自动重试 N 次 |
| `heartbeat` | 更新 run 日志；超时未心跳则失败 |

### 5.4 必须具备的工程属性

1. **幂等**：同一 `linear_task_id` + 同一「进入 Ready」事件只建一个活跃 run（用 Linear 评论或外部 DB 记 `run_id`）。
2. **超时**：例如 60–120 分钟无终态 → `Agent Failed`。
3. **审计**：每次 run 存 Job 快照、事件流、PR URL，方便对照「工厂」产出。
4. **密钥**：Linear API key、各 Agent token 只在编排环境；不进前端、不进仓库明文。

---

## 6. Agent Adapter 怎么接（可插拔）

每个 Adapter 实现同一接口即可，例如：

```text
start(job) → { external_id }
cancel(external_id)
mapWebhookOrPoll(external) → 标准事件[]
```

### 6.1 Cursor（可选之一）

- 调 Cursor Cloud Agent / Automation 相关 API（或由 Cursor Automation 听自定义 webhook 再跑）；
- 或：编排只负责改 Linear，**另建** Cursor Automation「Status = Agent Running」——但那会把触发逻辑拆两处，**不如编排统一调 Cursor API**（若你方有权限与配额）。

若暂时只用 Cursor、又不想写编排：可退回方案 A；一旦要第二家 Agent，再迁到本方案 B。

### 6.2 Claude Code / CLI 类

- Orchestrator worker 起容器或机器，注入 repo clone、`job` 文件、环境变量；
- 跑固定入口脚本（例如 `agent-runner --job job.json`）；
- 脚本内：读 Job → 按仓库 `AGENT.md` / SOP 执行 → `git` push → `gh`/`origin` 开 PR → POST `pr_opened` / `succeeded`。

### 6.3 自建 Agent SDK / 其他 SaaS

- 把 Job 映射成该产品的「session / task」创建请求；
- 用其 webhook 转成标准事件。

**新增一家 Agent = 新 Adapter 文件，不改 Linear 状态机。**

---

## 7. 端到端时序（Happy path）

```text
1. PM/TL 在 Linear 建 Story，写清验收标准
2. 拆出 Task（人工或「拆单 Agent」只读 Story、只写子 Issue，不改业务代码）
3. 负责人给 Task 填 agent/repo，拖到 Ready for Agent
4. Linear webhook → Orchestrator
5. Orchestrator：建 run → Task 改为 Agent Running → 调对应 Adapter.start(job)
6. Agent：按仓库 SOP 改代码、跑 pnpm verify（或等价）、开 PR
7. Adapter 上报 pr_opened → Orchestrator 评论 PR、状态 In Review
8. 人审 + CI 通过后合并；Git「PR merged」→ Orchestrator → Task Done
9. 若 Story 下 Task 全 Done → Story Done（或通知 TL）
```

失败路径：`failed` / 超时 → `Agent Failed` → 人改描述或换 agent 后拖回 `Ready for Agent`（新 `run_id`）。

---

## 8. 和「只接 Cursor」差在哪

| | 只接 Cursor Automations | 本文（Linear + 编排） |
|--|-------------------------|------------------------|
| 触发 | Cursor 直接听 Linear | **你们的服务**听 Linear |
| 换 Agent | 基本换不了 | Adapter 热插 |
| 队列/配额/审计 | 受 Cursor 产品形态限制 | 自己定 |
| 回写状态 | 靠 Agent 提示词自觉改 | **编排强制状态机** |
| 与本仓库 SOP | Cursor 读 `AGENT.md` | **任意 Agent** 被要求读同一 SOP |

Cursor 仍然可以是默认 `agent=cursor`；只是它降级为 **执行器之一**。

---

## 9. 落地步骤（按顺序做）

### Phase 0 — 约定（半天内能定完）

1. 在 Linear 建好 Task 工作流状态（上一节命名可照抄）。
2. 写一页团队约定：何时拖 `Ready for Agent`、Acceptance 模板、禁止事项。
3. 选定第一个 Adapter（建议先 CLI/自建或你最熟的一家，验证闭环；Cursor 可第二家再接）。

### Phase 1 — 竖切闭环（推荐第一个可演示切片）

1. Linear webhook → Orchestrator 只处理「→ Ready for Agent」。
2. 一个 **Mock Adapter** 或真实 Adapter：clone → 空提交/小改动 → 开 PR → 回调。
3. 回写：`Agent Running` → `In Review` →（手动或 Git webhook）`Done`。
4. 全程在 Linear 评论里能看到 run 链接与 PR。

**验收**：拖一张 Task，自动出现 PR，状态按表走完。

### Phase 2 — 接真 Agent + 本仓库 SOP

1. Adapter 启动时注入：读 `AGENT.md`、跑 `pnpm verify`、失败自修策略。
2. `job_kind=plan-only` 与 `implement` 分流。
3. `Blocked`：Agent 缺验收标准时提问并停。

### Phase 3 — 工厂化

1. 多仓库、`agent` 路由、并发上限、重试与死信队列。
2. 拆单 Agent（Story → Tasks）与实现 Agent 分离。
3. 度量：Lead time、Agent 一次成功率、人工介入率（可对照 `docs/SUMMARY.md` 成熟度路线）。

---

## 10. 明确不要做的事（YAGNI）

- 不要自建第二套看板替代 Linear。
- 不要在前端聊天台里塞派单状态机（本仓库 Dify 聊天是另一条线）。
- 不要让每个 Agent 各自改 Linear 状态且互不通气——**状态迁移以 Orchestrator 为准**。
- 不要「创建 Issue 就立刻 gen code」；用 `Ready for Agent` 当闸门。
- 不要把 LLM API Key 写进 Linear 字段或 git。

---

## 11. 与本仓库文档的关系

| 文档 | 角色 |
|------|------|
| **本文** | 工厂编排：Linear ↔ Agent 的怎么做 |
| [`how-ai-follows-sop.md`](./how-ai-follows-sop.md) | **单个** Agent 进仓库后如何按 SOP 写代码 |
| [`SUMMARY.md`](./SUMMARY.md) | 验证体系与规模化成熟度 |
| `AGENT.md` / poteto-mode | Agent 执行期强制流程 |

关系：**编排决定「哪张卡、哪个 Agent、何时跑」；SOP 决定「跑的时候怎么写才算合格」。**

---

## 12. 最小接口草图（实现时对照）

仅作设计锚点，语言不限。

```text
POST /webhooks/linear          # 验签 → 入队
POST /runs/:id/events          # Adapter 回调
GET  /runs/:id                 # 审计查询

Adapter.start(job) -> external_id
```

Linear 应用：开 webhook + API key（改状态、评论）。  
Git：PR opened/merged webhook 可选，用于 `Done` 门闩。

---

## 13. 小结

1. **看板用 Linear**，不要重造。  
2. **自建薄 Orchestrator**，听 `Ready for Agent`，回写状态。  
3. **Agent 全部走 Adapter**，Cursor 只是可选项。  
4. **仓库 SOP + `pnpm verify`** 保证代码质量；编排保证流程闭环。  
5. 先做 Phase 1 竖切，再接第二家 Agent。

---

## 下一步（需你点头后再写代码）

若认可本文：

1. 在仓库落地 `orchestrator/`（或独立 repo）的 Phase 1 竖切；或  
2. 先只加 Linear Issue 模板 + Acceptance 模板到 `.linear/` / `docs/`；或  
3. 先实现某一个具体 Adapter 的对接说明（指定 Agent 名）。

请直接回复要开哪一步。
