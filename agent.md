# AGENTS.md — Dify chat desk (create-dddfe layers)

React + TypeScript app that keeps business rules out of UI and IO. Prefer editing by layer; do not flatten everything into components or a global store.

## Stack

- React + Vite + TypeScript (create-dddfe layout)
- `react-router` for app routes
- Vitest for Domain / infrastructure unit tests
- Package manager: `pnpm`
- Dify Service API via Vite middleware (`server/difyApi.mjs`)

```bash
pnpm install
pnpm dev
pnpm test
pnpm lint
```

## Layers (dependency direction)

```
presentation  →  application  →  domain
      ↓               ↓
infrastructure implements application/ports
```

| Layer                 | Owns                                               | Must not                                   |
| --------------------- | -------------------------------------------------- | ------------------------------------------ |
| `src/domain/<bc>/`    | Model + pure rules                                 | Import React, fetch, queue, orchestrator   |
| `src/application/`    | Ports + use cases (call Domain, call ports)        | UI, concrete HTTP clients                  |
| `src/infrastructure/` | Adapters, queue, SSE helper                        | Business convergence rules                 |
| `src/presentation/`   | Pages, page-local components, shared `components/` | Embed HTTP / queue keys in page components |

Current BC: `chat` (workflow catalog + streaming messages). Template `order` / `user` / libs demos were removed.

## Domain package layout

```text
src/domain/<bc>/
  model.ts
  index.ts          # public barrel — outsiders import only from here
  *.test.ts         # pure tests; no DOM / network
```

Rules:

- Outsiders import only from `src/domain/<bc>` barrel.
- Domain stays deterministic and side-effect free.

## Application

- Define ports under `application/ports/` (interfaces only).
- One use case file per intent: `listWorkflows`, `sendChatMessage`, …

## Infrastructure

- Implement ports; put latency, abort, and queue keys here.
- Request coalescing / latest-wins belongs in `RequestQueue` (or equivalent), not Domain.
- Every infrastructure `fetch` / HTTP client call must run inside `RequestQueue.enqueue` (inject the queue via `createDeps`). Oxlint: `ddd/request-via-queue`.
- Streaming / SSE chat must use `enqueueSseJson(queue, …)` from `src/infrastructure/queue/sseRequest.ts` (POST + `text/event-stream` through the same queue; not bare `EventSource`).
- Upstream DTO ↔ domain translation lives in `src/infrastructure/acl/` only. Ports/domain use camelCase. Oxlint: `ddd/acl-boundary`, `ddd/no-upstream-shape`. Word list: [`docs/glossary-acl.md`](./docs/glossary-acl.md).

## Presentation

```text
src/presentation/
  router.tsx              # route table (chat desk)
  createAppDeps.ts        # inject RequestQueue into page deps
  pages/chat/             # ChatPage + createChatDeps
  components/base/        # shared widgets (Button, Form, Select, …)
```

- Before adding UI, read [`registry.json`](./registry.json). A new shared component ships with an `r/<name>.json` in the same change; `pnpm registry:check` fails until `registry.json` matches.

## Do / Don't

**Do**

- Import Domain only via `src/domain/<bc>` barrel from outside the package.
- Route every HTTP / SSE call through `RequestQueue` (`enqueue` / `enqueueSseJson`).

**Don't**

- Put fetch / `RequestQueue` / React hooks inside `domain/`.
- Reintroduce template order/admin/auth demo code unless product needs it.

## Enforced by lint / format

`pnpm lint` runs **oxlint** plus `oxlint/ddd-plugin.js`. When a check fails, the message names the file or function to use instead.

`pnpm fmt` / `pnpm fmt:check` runs **oxfmt**. Config: `.oxfmtrc.json`.

`pnpm lint` also runs `oxlint/check-css-bem.js` on `src/**/*.css`.

| Mistake                                                                                         | Check                         |
| ----------------------------------------------------------------------------------------------- | ----------------------------- |
| Domain imports React, fetch, storage, a queue, another layer, or any package other than `immer` | `ddd/domain-purity`           |
| Import of `src/domain/<bc>/someFile` from outside that package                                  | `ddd/domain-barrel`           |
| Application imports UI, infrastructure, `fetch`, or storage                                     | `ddd/application-boundary`    |
| Infrastructure imports UI, or an application use case instead of a port                         | `ddd/infrastructure-boundary` |
| Infrastructure calls `fetch` / axios / etc. outside `RequestQueue.enqueue`                      | `ddd/request-via-queue`       |
| Domain / application / presentation imports `src/infrastructure/acl/`                           | `ddd/acl-boundary`            |
| Domain / application uses upstream snake_case fields (`conversation_id`, …)                     | `ddd/no-upstream-shape`       |
| A page section value-imports domain, a use case, or a repository, or calls `applyChange`        | `ddd/section-viewmodel`       |
| A domain function named `applyOrderChange`, `updateOrder`, `mutateDraft`, and similar           | `ddd/apply-change-name`       |
| A native control or third-party widget that duplicates a file in `components/base/`             | `ddd/base-component`          |
| JSX `className` not BEM (`block`, `block__el`, `block--mod`, kebab-case)                        | `ddd/bem-classname`           |
| CSS nesting uses `&__` / `&--` instead of the full child class name                             | `check-css-bem`               |
| Anonymous / arrow callback in `useEffect` / `useLayoutEffect` / `useMemo` / `useCallback`       | `ddd/named-hook-callback`     |
| `cloneElement` / `React.cloneElement` in presentation                                           | `ddd/no-clone-element`        |
| `useImperativeHandle` in presentation (use a hook-returned API object instead)                  | `ddd/no-imperative-handle`    |

### CSS nesting BEM

When nesting CSS, **write the child class in full**. Do not use `&__` / `&--` shorthand.

```css
/* ❌ */
.page {
  &__hint {
    color: #666;
  }
}

/* ✅ */
.page {
  .page__hint {
    color: #666;
  }
}
```

## Base components

Put a shared widget at `src/presentation/components/base/<Name>.tsx`. `ddd/base-component` stays quiet until that file exists. The implementation inside `base/` may use the native element. Every other file under `src/` must use the base component.

| When this file exists | Do not write this outside `base/`                                                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `DatePicker.tsx`      | `<input type="date">`, `datetime-local`, `month`, `week`, `time`; another `DatePicker` import; `react-datepicker`; `@mui/x-date-pickers`   |
| `Form.tsx`            | `<form>`; another `Form` import; `formik`. Zod stays on the page schema; `Form` parses one field and calls `onCommit` only when it matches |
| `Text.tsx`            | `<p>`, `<span>`, `<h1>`–`<h6>`; another `Text` import                                                                                      |
| `Input.tsx`           | `<textarea>`; `<input>` of type text, email, password, search, tel, url, or with no type                                                   |
| `Select.tsx`          | `<select>`                                                                                                                                 |
| `Button.tsx`          | `<button>`                                                                                                                                 |

Stories live next to the implementation. `pnpm storybook` opens the catalog.
