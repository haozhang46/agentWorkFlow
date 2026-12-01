# Linear → AI 代码工厂：Story → Task → Code → 状态闭环

> 目标：用 **Linear 当 Story/Task 真相源**，用一层 **很薄的编排** 触发任意 AI Agent 写代码，再把结果回写 Task 状态。  
> Agent 可以是 Cursor Cloud Agent、Claude Code、Devin、自建 Agent SDK、或其他——**编排不绑死某一家**。

本文是 **怎么做** 的设计与落地指南，不是实现代码。实现时可按文末「最小切片」开工。

---

## 1. 你要的闭环（一句话）

```text
提 Story → 拆成 Task
  → 【分析】出 Preflight（改表？迁移？架构？依赖？性能？…）
  → 闸门通过 → Task「可实现」
  → 实现 Agent 按 Preflight 契约写代码 / 开 PR
  → 回写 Task 状态 → 下一个 Task
```

中间**不能**只有「状态一变就 gen code」。后端尤其要把「要不要动库 / 动依赖 / 动热点路径」从实现里拆出来，先结构化判定，再允许写代码。

**不要**再造一套 Jira。看板用 Linear；你们只造：**状态机 + 队列 + Agent Adapter + Preflight 契约**。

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
| **Orchestrator** | 听状态变化、入队、选 Adapter、**Preflight 闸门与冻结**、超时/重试、回写 Linear、记 run 日志 | 具体写业务代码 |
| **Analyze Agent** | 只读仓库，产出 Preflight（改表/迁移/架构/依赖/性能等） | 改业务代码、开实现 PR |
| **Implement Agent** | 按冻结 Preflight 改代码/迁移/测试并开 PR | 擅自扩大范围或跳过契约 |
| **Agent Adapter** | 把「标准化 Job」翻译成该 Agent 的 API/CLI；上报进度与产物 URL | 看板规则、全局排队策略 |
| **Repo + CI** | 代码、PR、架构/迁移/依赖执法、`verify` 等质量门 | 业务优先级 |

仓库 SOP（`AGENT.md`、playbook、ArchUnit / `pnpm verify` 等）挂在 **Agent 侧 / 仓库侧**；**工程决策结论**挂在 Preflight，不塞进 Linear 自定义字段地狱（报告可贴评论 + 编排侧存快照）。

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
| `job_kind` | 任务类型 | `analyze` / `implement` / `fix` / `plan-only` |
| `stack` | 技术栈画像（决定用哪套 Preflight 清单） | `jvm-backend` / `node-fe` / `…` |
| `run_id` | 最近一次工厂 run（回写） | `run_01H…` |
| `preflight_ref` | 分析产物链接或评论 id | Linear comment / artifact URL |

### 4.2 推荐状态机（Task）

名字可按团队改；**语义不要改乱**。中间必须有 **分析 → 闸门 → 实现**，不能从 Backlog 直接跳到写代码。

```text
Backlog
  → Needs Analysis       ← 人/拆单完成后进入；编排派「分析 Agent」
  → Analysis Review      ← Preflight 已贴出；等人或自动闸门
  → Ready for Agent      ← 闸门通过；才允许派「实现 Agent」
  → Agent Running        ← Orchestrator 已派实现单；防重复触发
  → In Review            ← 已有 PR；等人 / CI（含架构/迁移检查）
  → Done                 ← PR 合入或验收通过
  → Agent Failed         ← 可重试：退回 Needs Analysis 或 Ready for Agent
  → Blocked              ← 缺信息；分析/实现 Agent 提问后停住
```

**Story 状态**可更粗：`In Progress`（有子 Task 在跑）→ `Done`（子 Task 全 Done）。可用 Linear 父级滚动或 Orchestrator 在子 Task 完成时刷新父 Issue。

### 4.3 谁触发哪一步

| 迁移 | 谁触发 | 跑谁 |
|------|--------|------|
| → `Needs Analysis` | 人拖、或拆单 Agent 建完 Task | **Analyze** Adapter（只读仓库 + 写评论，不改业务代码） |
| → `Ready for Agent` | 人点批准，或 Orchestrator 见 Preflight 全绿自动过闸 | — |
| → `Agent Running` | 进入 `Ready for Agent` 的 webhook | **Implement** Adapter（按 Preflight 契约改代码） |

可选加强：

- 仅当描述里有 `## Acceptance` 才允许进 `Needs Analysis`；
- Label `ai-ok` / `perf-sensitive` / `schema-touch` 影响闸门松紧；
- `job_kind=plan-only` 停在 `Analysis Review`，不开实现。

---

## 5. 中间层：开工前分析（后端怎么判断那些事）

### 5.1 为什么中间会「太简单」

若流水线是 `Ready → 直接 gen code`，模型会在同一轮里拍脑袋决定：

- 要不要改表、要不要 migration；
- 能不能加新 jar；
- 是否踩分层 / 模块边界；
- 是否打到 JVM 热点。

这些决定**必须先产出可审查的结构化结论**，再授权写代码。做法是拆成两个 Job：

| Job | 输入 | 输出 | 允许改 git？ |
|-----|------|------|--------------|
| **analyze** | Story/Task + 仓库只读 | **Preflight Report**（贴 Linear） | 否（或只允许开「分析注释」空 PR，默认否） |
| **implement** | Task + **已批准的 Preflight** | 代码 + 迁移 + 测试 + PR | 是，且不得超出 Preflight 声明范围 |

编排规则：**没有 `preflight.status=approved`，禁止 `implement`。**

### 5.2 Preflight Report（契约格式）

分析 Agent **必须**在 Linear 评论贴一份机器可解析块（YAML/JSON 均可）。实现 Agent 与闸门只认这份契约，不认闲聊。

```yaml
preflight_version: 1
task_id: TASK-123
stack: jvm-backend
summary: "一句话：改什么、为什么"

schema:
  change: none | additive | breaking   # 是否需要改表/索引/约束
  rationale: "对照验收标准与现有实体/表的结论"
  tables: []                            # 涉及表
  proposed_ddl_sketch: []             # 仅草图，真正 DDL 在 migration 里

migration:
  needed: false
  kinds: []                             # ddl | dml | backfill | expand_contract
  tool: flyway | liquibase | other | none
  rollback: none | script | expand_contract
  notes: ""

architecture:
  ok: true | false | unknown
  modules_touched: []                 # 如 order-api, order-domain, order-infra
  layer_plan: []                      # 例：domain 加规则 / infra 加 repo / api 加 DTO
  violations_risk: []                 # 可能越层、循环依赖、跨 BC 直连等
  enforcers: []                       # ArchUnit / Checkstyle / 模块插件 等仓库已有工具

dependencies:
  new_libs: []                        # 默认必须为空；非空则硬闸门
  rationale: ""
  bom_aligned: true | false | n/a

jvm_perf:
  risk: low | medium | high
  hot_path: false
  concerns: []                        # 例：N+1、大对象、同步阻塞、无界队列、全表扫
  required_checks: []                 # 例：JMH、现有压测、看 metrics 看板

api_compat:
  change: none | additive | breaking
  notes: ""

observability:
  logs_metrics_traces: []             # 要不要新指标/日志字段

tests:
  unit: []
  integration: []
  migration_test: false

open_questions: []                    # 非空 → 状态 Blocked，禁止过闸
gate:
  auto_approvable: true | false
  hard_blocks: []                     # 例：breaking schema、new_libs、perf high
```

字段可以按团队裁剪，但 **schema / migration / architecture / dependencies / jvm_perf / open_questions / gate** 建议后端 Task 必填。

### 5.3 每一项「怎么判断」（方法，不是感觉）

原则：**对照验收标准 → 搜现有模型/表/模块 → 写结论与证据路径**。分析 Agent 被要求在 `rationale` 里写「看了哪些文件/表」，禁止无证据断言。

#### A. 是否需要改表（`schema.change`）

| 信号 | 倾向 |
|------|------|
| 新持久化字段、新实体、新唯一约束、新查询维度要落库 | `additive` 或 `breaking` |
| 仅改 API 拼装、缓存、只读投影且已有列够用 | `none` |
| 改已有列语义、删列、改类型、改不可空 | `breaking` |

做法：

1. 从 Acceptance 抽出「要记住的状态」列表；
2. 在仓库定位实体 / `*.sql` / Flyway·Liquibase / JOOQ·MyBatis 映射；
3. 做差集：缺列/缺表/缺索引 → 需要 schema；
4. 若只是计算字段或不落库 → `none`，并写明为何不落库。

**硬闸门**：`breaking` 必须人批；`additive` 可按团队策略自动过或人批。

#### B. 是否需要 DB 同步 script（`migration`）

规则很硬：

```text
schema.change != none  ⇒  migration.needed == true
migration.needed == true  ⇒  实现 PR 必须包含仓库约定目录下的脚本
                            （如 db/migration/Vxxx__….sql），禁止只改实体不改脚本
```

还要区分：

| 种类 | 何时 |
|------|------|
| `ddl` | 建表/加列/加索引 |
| `dml` / `backfill` | 改已有数据含义、回填默认值 |
| `expand_contract` | 大表/高风险变更：先扩列双写，再切读，再收缩 |

分析阶段只定 **需要哪种 + 用何工具 + 回滚策略**；真正写脚本是 **implement** 的事，但 Preflight 已把它列为必交付物。CI 可加检查：实体变更 diff 时 migration 目录必须有同 PR 文件。

#### C. 是否符合架构规范（`architecture`）

不要靠实现 Agent「自觉」。分三层：

1. **分析时**：点名会动的 module / layer（DDD、六边形、Maven/Gradle module 皆可），列出禁止事项（如 api 不直连 dao、domain 不依赖 Spring）。
2. **实现时**：只准改 `modules_touched` 声明范围；超范围 → 实现 Agent 先回分析或 `Blocked`。
3. **PR/CI**：跑仓库已有执法器（ArchUnit、模块边界插件、本仓库类比 `oxlint ddd/*` / `pnpm verify`）。**CI 红则不能 Done。**

`architecture.ok=false` 或 `violations_risk` 含「必破边界才能做」→ **硬闸门**，先改方案或升人工设计，不要让 Agent 硬写。

#### D. 是否需要新 jar 包（`dependencies`）

默认策略：**不准加依赖**。

| 情况 | 动作 |
|------|------|
| 现有 BOM / 已有库能完成 | `new_libs: []` |
| 认为必须新库 | 写入坐标+版本+理由+许可证；`gate.auto_approvable=false` |
| 与 BOM 不对齐 / 未知来源 | 硬拦截 |

实现 Agent 若在 PR 里改 `pom.xml` / `build.gradle*` 引入 Preflight 未批准的坐标 → Orchestrator/CI 视为失败（可用 diff 白名单脚本）。

#### E. JVM 性能（`jvm_perf`）

分析时问三句：

1. 是否在已知热点路径（下单、支付回调、大批量任务、高频查询）？
2. 是否引入明显复杂度风险（全表扫、N+1、同步远程调用在请求线程、无界队列/缓存、大对象序列化）？
3. 仓库是否已有压测/JMH/性能基线可跑？

| risk | 含义 | 闸门 |
|------|------|------|
| `low` | 边角 CRUD、无新查询模式 | 可自动过；实现仍按规范写 |
| `medium` | 有新查询/批处理但不在核心热点 | 要求 `required_checks`（如 explain、集成测试数据量） |
| `high` | 热点或明显风险 | **硬闸门**；人批 + 实现后必须留指标或压测证据 |

Label `perf-sensitive` 或路径命中配置的「热点包名」时，把默认 risk 下限抬到 `medium`。

#### F. 其它建议一并判断（同报告）

- **API 兼容**：对外契约是否 breaking；
- **可观测性**：新失败模式要不要 metrics/log；
- **测试清单**：单测 / 集成 / migration 测试是否要写——实现 Agent 的 Definition of Done。

### 5.4 闸门（Orchestrator 逻辑）

```text
收到 analyze 完成事件
  → 解析 Preflight
  → 若 open_questions 非空        → Blocked（等人回评论后再 Needs Analysis）
  → 若 gate.hard_blocks 非空
       或 auto_approvable=false   → Analysis Review（等人点批准）
  → 否则                         → 自动 Ready for Agent
```

人在 Linear 点「Approve preflight」（或加 label `preflight-approved`）→ Orchestrator 写入 `preflight.status=approved` 快照（防事后篡改评论）→ 才派 implement。

### 5.5 实现 Agent 如何「遵守」中间结论

发给 Implement Adapter 的 Job 必须带上 **冻结的 Preflight 快照**。提示词/SOP 约束：

1. 先读 Preflight，再改代码；
2. `schema.change!=none` 时同一 PR 必须含 migration；
3. 禁止新增未批准依赖；
4. 不超出 `modules_touched`；
5. `jvm_perf.required_checks` 必须在 PR 描述或测试里落地；
6. 若发现 Preflight 错了 → **停**，回 `Needs Analysis` 或 `Blocked`，禁止边写边改契约。

仓库侧用执法器托底（测试、ArchUnit、migration 检查、依赖 diff），避免「只靠提示词」。

### 5.6 和本仓库（前端 DDD 模板）的类比

本仓库若跑工厂，对应关系是：

| 后端 Preflight | 本仓库类比 |
|----------------|------------|
| schema / migration | 通常 `none`（无 DB）；若以后有 BFF 持久化再启用 |
| architecture | 点名 Domain/Application/Infrastructure/Presentation + `oxlint ddd/*` |
| new jar | 新 npm 依赖；默认禁止，同等硬闸门 |
| jvm_perf | bundle / 运行时性能；`verify:bundle` 等 |
| 实现后验证 | `pnpm verify` |

**后端业务仓**应有自己的 `AGENT.md` + playbook（Feature 里强制 Preflight 字段）+ CI 执法；本文不绑死某一家 Agent，只定契约。

### 5.7 Java 后端：有没有类似 oxlint / CI 压测？

**有架构执法，但形态不同；全量 JVM 压测一般不塞进每个 PR。**

#### 架构：最接近 FE `oxlint ddd/*` 的是 **ArchUnit**（+ 可选 Spring Modulith）

| FE（本仓库） | Java 后端常见做法 |
|--------------|-------------------|
| oxlint `ddd/*` 扫 import / 分层 | **ArchUnit**：用 JUnit 写规则（domain 不依赖 Spring、web 不直连 dao、包无环依赖） |
| 每次 `pnpm lint` / PR CI | ArchUnit 挂在 **`./gradlew test` / `mvn test`**，**每个 PR 必跑**（秒～十几秒级） |
| 历史债一次清不完 | `FreezingArchRule`：只拦**新增**违规，旧债冻结后慢慢还 |
| 模块边界 | **Spring Modulith** `ApplicationModules.verify()`：模块无环、禁止碰别模块 internal；可叠 jMolecules DDD 规则 |
| 静态气味 | SpotBugs / Error Prone / Checkstyle / PMD / Spotless（偏 bug/风格，不替代分层规则） |
| 依赖治理 | Maven/Gradle **BOM** + Enforcer（禁依赖、禁版本漂移）+ OWASP/依赖 CVE 扫描 |

ArchUnit 示例（语义对标「Domain 不许碰框架」）：

```java
@ArchTest
static final ArchRule domain_pure =
    noClasses().that().resideInAPackage("..domain..")
        .should().dependOnClassesThat()
        .resideInAnyPackage("org.springframework..", "..infrastructure..")
        .because("domain must stay pure");
```

Spring 模块化单体可再加：

```java
ApplicationModules.of(Application.class).verify();
```

**工厂侧约定**：`architecture.enforcers` 写明 `archunit` / `modulith`；实现 Agent 本地先跑这些测试；CI 红不得进 `Done`。

#### 性能：没有和 oxlint 对等的「每次 PR 全量压测」——分层做

| 层级 | 工具 | 何时跑 | 作用 |
|------|------|--------|------|
| **微基准** | **JMH** | 改热点算法/序列化时；常 **nightly** 或手动，少进每个 PR | 比两个实现谁更快；对 CI 噪声敏感 |
| **API/服务压测** | Gatling / JMeter / k6 | **nightly / 预发 / release**；偶发「smoke 压测」job | QPS、p95/p99、错误率相对基线 |
| **集成态性能信号** | 带数据量的集成测试、SQL explain、超时断言 | 可进 PR（轻量） | 拦住明显 N+1 / 全表扫，不是正式容量证明 |
| **运行时画像** | JFR / async-profiler / Micrometer+看板 | 预发与生产 | 真实 GC、分配、锁竞争；不替代设计期 Preflight |

**推荐 CI 策略（后端工厂默认）**：

```text
每个 PR（快门，对标 pnpm verify）:
  unit + ArchUnit/Modulith + 迁移检查 + 依赖 enforcer
  +（可选）针对改动包的轻量集成 / 超时断言

Preflight.jvm_perf.risk = medium|high 时额外要求:
  medium → PR 描述附 explain / 数据量集成结论；或触发「小流量 smoke」job
  high   → 人批 + 合并前跑 Gatling/JMH 对比基线（可单独 workflow_dispatch / nightly 门禁）

不要: 每个小 CRUD PR 都跑全链路压测（慢、不稳、贵）
```

和 Preflight 的衔接：`jvm_perf.required_checks` 应写成可执行项，例如 `jmh:OrderPricingBenchmark`、`gatling:CheckoutSimulation`、`ci:archunit`——Orchestrator/实现 Agent 只认这些名字是否在 CI 绿过。

#### 一句话对照

- **架构**：Java 用 **ArchUnit（± Modulith）当 oxlint**，挂普通测试进 PR。  
- **性能**：用 **JMH + Gatling/k6 分层**；PR 保架构与正确性，压测保容量——**按风险触发，不按每个 PR 全量扫射**。

### 5.8 JVM 性能测试怎么接到 CI（可照抄的接法）

目标不是「每个 PR 打满压测」，而是：**三条流水线 + 明确门禁**，并和 Preflight 的 `jvm_perf.required_checks` 对上号。

#### 总览：三条流水线

```text
┌─────────────────────┐
│ 1) pr-verify        │  每个 PR：单测 + ArchUnit +（可选）perf-smoke 超时断言
└─────────┬───────────┘
          │
┌─────────▼───────────┐
│ 2) perf-jmh         │  path filter / label `perf-jmh` / risk≥medium
│    对比 main 基线    │  回归超阈值 → fail 或仅评论告警
└─────────┬───────────┘
          │
┌─────────▼───────────┐
│ 3) perf-load        │  nightly + workflow_dispatch + label `perf-load`
│    Gatling/k6       │  打 staging；绝对 SLO + 相对基线；上传报告 artifact
└─────────────────────┘
```

| Check 名（写进 Preflight） | 流水线 | 何时必绿 |
|----------------------------|--------|----------|
| `ci:archunit` | `pr-verify` | 每个实现 PR |
| `ci:perf-smoke` | `pr-verify` 里可选 job | `jvm_perf.risk≥medium` |
| `jmh:<BenchmarkClass>` | `perf-jmh` | risk≥medium 且改到热点代码，或打了 label |
| `gatling:<Simulation>` | `perf-load` | risk=high，或发布前 / nightly 门禁 |

GitHub 上把对应 job 配成 **required check**（或用 ruleset：有 label `perf-load` 时才要求该 check）。工厂 Orchestrator 只看这些 check 是否 success。

#### A. PR 里只放「性能烟雾」，不是压测

在普通集成测试里断言「别太离谱」（防 N+1 / 接口炸），例如固定数据量下接口必须在 N ms 内结束。这挂在 `pr-verify`，和单测一起跑。

```text
./gradlew test archUnitTest
./gradlew perfSmokeTest   # 可选，仅当 path 命中 hot 包或 label
```

**不要**在这里起 Gatling 打几千 RPS。

#### B. JMH 接到 CI（微基准回归）

仓库结构建议独立模块 `benchmarks/`（JMH 插件），输出 JSON：

```bash
# Gradle 示例
./gradlew :benchmarks:jmh \
  -PjmhInclude='.*OrderPricingBenchmark' \
  -PjmhArgs='-rf json -rff build/jmh-result.json -wi 3 -i 5 -f 1 -t 1'
```

**GitHub Actions 模式**（PR 对比 `main` 基线；合并后更新基线）：

```yaml
# .github/workflows/perf-jmh.yml
name: perf-jmh
on:
  pull_request:
    paths:
      - '**/order/**'
      - 'benchmarks/**'
      - '.github/workflows/perf-jmh.yml'
  push:
    branches: [main]
  workflow_dispatch:

concurrency:
  group: perf-jmh-${{ github.ref }}
  cancel-in-progress: true

jobs:
  jmh:
    runs-on: ubuntu-latest
    # 自托管「性能机」更稳；共享 runner 噪声大，阈值要放宽
    timeout-minutes: 45
    permissions:
      contents: write
      pull-requests: write
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '21'
          cache: gradle
      - name: Run JMH
        run: |
          ./gradlew :benchmarks:jmh \
            -PjmhArgs='-rf json -rff benchmarks/jmh-result.json -wi 3 -i 5 -f 1 -t 1'
      - name: Compare / store baseline
        # 任选：自写脚本，或社区 action（如 jmh-benchmark-action）
        # 思路：PR 下载 main 的 baseline.json，算 score 相对变化
        # 慢于阈值（如 -10%）→ exit 1；push main 则上传新基线（独立 branch 或 artifact）
        run: python scripts/compare_jmh.py \
          --candidate benchmarks/jmh-result.json \
          --baseline-ref origin/main \
          --fail-threshold -0.10
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: jmh-result
          path: benchmarks/jmh-result.json
```

要点：

1. **固定机器画像**（CPU 型号/禁用 turbo 很难在 GitHub-hosted 上保证）→ 阈值建议 **10%～20%**，先测「自己比自己」的噪声再定。  
2. **Warmup + 足够 iteration**；结果用 **主指标**（如 `ops/s` 或 `ns/op`）对比，不要盯单次毛刺。  
3. 基线存 **独立 branch**（如 `perf-baselines`）或 `main` 上的 `benchmarks/baseline.json`（更新要刻意，勿每次自动吞回归）。  
4. PR 可用 path filter / label `perf-jmh` 触发，避免无关 PR 空跑。

#### C. Gatling / k6 接到 CI（服务压测）

打的是 **已部署的 staging**（或 CI 里 docker-compose 起的短命环境），不是「编译期魔法」。

```yaml
# .github/workflows/perf-load.yml
name: perf-load
on:
  schedule:
    - cron: '0 16 * * *'          # nightly
  workflow_dispatch:
    inputs:
      base_url:
        default: https://staging.example.com
  pull_request:
    types: [labeled]

jobs:
  gatling:
    if: >
      github.event_name != 'pull_request' ||
      contains(github.event.pull_request.labels.*.name, 'perf-load')
    runs-on: ubuntu-latest
    timeout-minutes: 40
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '21'
          cache: maven
      # 若打本地栈：先 compose up 应用 + 依赖，再压
      # - run: docker compose -f docker-compose.perf.yml up -d --wait
      - name: Run Gatling
        id: gatling
        continue-on-error: true
        run: |
          mvn -f perf/pom.xml gatling:test \
            -DbaseUrl=${{ github.event.inputs.base_url || 'https://staging.example.com' }} \
            -Dgatling.simulationClass=com.example.CheckoutSimulation
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: gatling-report
          path: perf/target/gatling/
      - name: Enforce gates
        if: steps.gatling.outcome == 'failure'
        run: exit 1
```

**门禁写在 Simulation 断言里**（绝对 SLO）+ **脚本对比基线**（相对回归）：

```text
绝对（每次跑）:  errorRate < 1% 且 p95 < 500ms（示例）
相对（对比 baseline.json）: p95 恶化 < 15%，吞吐下降 < 10%
基线：仅 main 上「刻意晋升」的一次成功 nightly，不要自动吃掉每一次轻微变差
```

k6 同理：`k6 run --out json=result.json script.js`，用 `thresholds` 做绝对门，再用脚本比基线。

#### D. 和工厂 / PR 合并策略怎么绑

```text
Preflight.jvm_perf.risk = low
  → 只要 pr-verify（含 ArchUnit）

risk = medium
  → 实现 Agent 在 PR 打 label perf-jmh 或 path 自动触发
  → required: jmh 相关 check（或 ci:perf-smoke）
  → 可选：评论贴 JMH 对比表

risk = high
  → 打 label perf-load；合并前 required: gatling/k6 check 绿
  → Staging 必须是与生产接近的规格；报告 artifact 留存
```

Branch protection 示例：`pr-verify` 常驻 required；`perf-jmh` / `perf-load` 用 **ruleset + label** 或 Orchestrator 在 Linear/GitHub 上动态要求（合并机器人查 check 名是否 ∈ `required_checks`）。

#### E. 落地顺序（别一次上全套）

1. **先** ArchUnit + `pr-verify`（架构门）。  
2. **再** 给 1～2 个真热点加 JMH + `perf-jmh.yml` + 人工定阈值。  
3. **再** staging + Gatling nightly；观察一周噪声后再设相对阈值。  
4. **最后** 接到 Preflight：`required_checks` 写成 CI job 真名，Agent/编排认 check。

常见坑：共享 GitHub runner 抖动当回归、每个 PR 全量压测、自动更新基线吞掉变慢、压测打到无隔离的共享 staging 被别人流量污染。

---

## 6. Orchestrator：最小该有什么

不必上巨型平台。一个小服务（Node / Python 均可）即可。

### 6.1 输入

Linear **Issue status changed** webhook（或轮询 API，webhook 优先）：

- `Needs Analysis` → 派 `job_kind=analyze`
- `Ready for Agent` → 校验 **已批准 Preflight 快照** 存在 → 派 `job_kind=implement`
- 校验：是 Task（有 parent Story）、必填字段齐全、未在跑

### 6.2 标准化 Job（所有 Adapter 共用）

```json
{
  "run_id": "run_01HX…",
  "linear_task_id": "TASK-123",
  "linear_task_url": "https://linear.app/…",
  "story_id": "STOR-9",
  "title": "…",
  "description": "…（含验收标准）",
  "repo": "org/order-service",
  "base_branch": "main",
  "agent": "claude-code",
  "stack": "jvm-backend",
  "job_kind": "analyze",
  "preflight": null,
  "callback_url": "https://orchestrator.example/runs/run_01HX…/events"
}
```

`implement` 时同一结构，但 `job_kind=implement` 且 `preflight` 为 **编排侧冻结的报告对象**（不是让 Agent 再去刮评论）。

**原则**：Linear 的细节在编排层消化完；Adapter 只看见 Job。

### 6.3 输出事件（Adapter → Orchestrator）

| 事件 | 编排动作 |
|------|----------|
| `started` | analyze → 保持/标 Running 分析中；implement → `Agent Running` |
| `preflight_submitted` | 解析报告 → `Analysis Review` 或自动 `Ready for Agent` |
| `needs_input` | Task → `Blocked`；把问题贴到 Linear 评论 |
| `pr_opened` | 评论 PR 链接；Task → `In Review` |
| `succeeded` | 若策略是「有 PR 即成功」→ `In Review`；若「合并才算」则等 Git webhook |
| `failed` | Task → `Agent Failed`；评论错误摘要；可配置自动重试 N 次 |
| `heartbeat` | 更新 run 日志；超时未心跳则失败 |

### 6.4 必须具备的工程属性

1. **幂等**：同一 `linear_task_id` + 同一「进入某派单状态」事件只建一个活跃 run。
2. **超时**：analyze 可更短（如 15–30 分钟）；implement 60–120 分钟无终态 → `Agent Failed`。
3. **审计**：每次 run 存 Job 快照、Preflight 冻结副本、事件流、PR URL。
4. **密钥**：Linear API key、各 Agent token 只在编排环境；不进前端、不进仓库明文。

---

## 7. Agent Adapter 怎么接（可插拔）

每个 Adapter 实现同一接口即可，例如：

```text
start(job) → { external_id }
cancel(external_id)
mapWebhookOrPoll(external) → 标准事件[]
```

同一 Adapter 可跑 analyze / implement；靠 `job_kind` 切换系统提示词与权限（analyze：只读 clone；implement：可写分支）。

### 7.1 Cursor（可选之一）

- 调 Cursor Cloud Agent / Automation 相关 API（或由 Cursor Automation 听自定义 webhook 再跑）；
- 或：编排只负责改 Linear，**另建** Cursor Automation——但触发逻辑拆两处不如编排统一调 Cursor API（若你方有权限与配额）。

若暂时只用 Cursor、又不想写编排：可退回方案 A；一旦要第二家 Agent，再迁到本方案 B。

### 7.2 Claude Code / CLI 类

- Orchestrator worker 起容器或机器，注入 repo clone、`job` 文件、环境变量；
- 跑固定入口脚本（例如 `agent-runner --job job.json`）；
- analyze：只读 + 输出 Preflight；implement：读冻结 Preflight → 按仓库 `AGENT.md` / SOP → verify → 开 PR。

### 7.3 自建 Agent SDK / 其他 SaaS

- 把 Job 映射成该产品的「session / task」创建请求；
- 用其 webhook 转成标准事件。

**新增一家 Agent = 新 Adapter 文件，不改 Linear 状态机与 Preflight 契约。**

---

## 8. 端到端时序（Happy path）

```text
1. PM/TL 在 Linear 建 Story，写清验收标准
2. 拆出 Task（人工或拆单 Agent）；填 stack=jvm-backend 等
3. 拖到 Needs Analysis → Orchestrator 派 analyze
4. 分析 Agent：只读仓库，贴 Preflight（改表/迁移/架构/依赖/JVM…）
5. 闸门：自动过或 Analysis Review 人批 → Ready for Agent
6. Orchestrator 带冻结 Preflight 派 implement
7. 实现 Agent：按契约改代码；需要则写 migration；跑仓库 verify/ArchUnit；开 PR
8. CI 红则不得 Done；绿 + 人审合并 → Task Done
9. Story 下 Task 全 Done → Story Done
```

失败路径：`failed` / 超时 → `Agent Failed`；Preflight 被否 → 回 `Needs Analysis`（新 `run_id`）。发现契约错误 → `Blocked` / 重分析，禁止实现 Agent 私自改范围。

---

## 9. 和「只接 Cursor」差在哪

| | 只接 Cursor Automations | 本文（Linear + 编排） |
|--|-------------------------|------------------------|
| 触发 | Cursor 直接听 Linear | **你们的服务**听 Linear |
| 中间分析 | 多靠一次对话里临场发挥 | **强制 Preflight + 闸门** |
| 换 Agent | 基本换不了 | Adapter 热插 |
| 队列/配额/审计 | 受 Cursor 产品形态限制 | 自己定（含 Preflight 冻结） |
| 回写状态 | 靠 Agent 提示词自觉改 | **编排强制状态机** |
| 与仓库 SOP | Cursor 读 `AGENT.md` | **任意 Agent** 读同一 SOP + 同一契约 |

Cursor 仍然可以是默认 `agent=cursor`；只是它降级为 **执行器之一**。

---

## 10. 落地步骤（按顺序做）

### Phase 0 — 约定（半天内能定完）

1. 在 Linear 建好含 `Needs Analysis` / `Analysis Review` 的工作流。
2. 定 Preflight 字段与硬闸门（breaking schema、新依赖、perf high）。
3. 选定第一个 Adapter；定 analyze / implement 两套提示词入口。

### Phase 1 — 竖切闭环（推荐第一个可演示切片）

1. webhook：`Needs Analysis` → mock analyze 贴固定 Preflight；人批 → `Ready` → mock implement 开空 PR。
2. 证明状态机与冻结快照，不先追求真智能。

**验收**：一张后端风格 Task 能走完「分析评论 → 批准 → PR」。

### Phase 2 — 真分析 + 真实现

1. analyze 会读实体/migration/模块边界并填真实 Preflight。
2. implement 消费冻结报告；CI 加 migration/依赖 diff/架构检查。
3. `Blocked` 与重分析路径跑通。

### Phase 3 — 工厂化

1. 多仓库、`stack` 路由不同 Preflight 模板、并发上限、死信队列。
2. 拆单 / 分析 / 实现 三角色分离（可同一 Agent 产品，不同 job_kind）。
3. 度量：分析一次通过率、硬闸门拦截率、实现超范围失败率、Lead time。

---

## 11. 明确不要做的事（YAGNI）

- 不要自建第二套看板替代 Linear。
- 不要在前端聊天台里塞派单状态机（本仓库 Dify 聊天是另一条线）。
- 不要让每个 Agent 各自改 Linear 状态且互不通气——**状态迁移以 Orchestrator 为准**。
- 不要「创建 Issue / 一进 Ready 就 gen code」；**先 Preflight**。
- 不要把「是否改表/加 jar/性能」只写在聊天散文里——**必须进契约字段**。
- 不要让实现 Agent 在写代码时顺便「修正」未批准的大范围方案。
- 不要把 LLM API Key 写进 Linear 字段或 git。

---

## 12. 与本仓库文档的关系

| 文档 | 角色 |
|------|------|
| **本文** | 工厂编排 + **Preflight 中间层** |
| [`how-ai-follows-sop.md`](./how-ai-follows-sop.md) | **单个** Agent 进仓库后如何按 SOP 写代码 |
| [`SUMMARY.md`](./SUMMARY.md) | 验证体系与规模化成熟度 |
| `AGENT.md` / poteto-mode | Agent 执行期强制流程 |

关系：**编排决定「哪张卡、分析还是实现、何时跑」；Preflight 决定「后端关键工程决策」；SOP/CI 决定「写出来算不算合格」。**

---

## 13. 最小接口草图（实现时对照）

仅作设计锚点，语言不限。

```text
POST /webhooks/linear          # 验签 → 入队（按状态分支 analyze/implement）
POST /runs/:id/events          # Adapter 回调（含 preflight_submitted）
GET  /runs/:id                 # 审计查询（含冻结 preflight）
POST /tasks/:id/approve-preflight

Adapter.start(job) -> external_id
```

Linear 应用：开 webhook + API key（改状态、评论）。  
Git：PR opened/merged webhook 可选，用于 `Done` 门闩。  
CI：migration 共存检查、依赖 diff、ArchUnit/模块边界。

---

## 14. 小结

1. **看板用 Linear**，不要重造。  
2. **中间加 Preflight**：改表 / 迁移 / 架构 / 新 jar / JVM 性能先结构化判定再写码。  
3. **分析与实现拆开**；无批准契约不得 implement。  
4. **Orchestrator + Adapter** 可插拔；Cursor 只是可选项。  
5. **仓库 SOP + CI 执法** 托底；提示词不够。  
6. 先 Phase 1 状态机竖切，再上真后端分析。

---

## 下一步（需你点头后再写代码）

若认可本文：

1. 落 Phase 1 竖切（含 mock Preflight + 批准闸门）；或  
2. 先加 Linear 模板 + 后端 Preflight YAML 样例到 `docs/templates/`；或  
3. 指定一家 Agent，写 analyze/implement 两套对接说明。

请直接回复要开哪一步。
