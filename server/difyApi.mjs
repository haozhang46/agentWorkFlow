import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const SAMPLE = [
  {
    id: "sample-support",
    name: "Sample Support Chatflow",
    description: "Local mock when Dify is offline.",
    mode: "chatflow",
    apiKey: "",
  },
  {
    id: "sample-agent",
    name: "Sample Research Agent",
    description: "Mock agent for UI demos.",
    mode: "agent",
    apiKey: "",
  },
];

function loadWorkflows() {
  if (process.env.DIFY_WORKFLOWS_JSON?.trim()) {
    try {
      return JSON.parse(process.env.DIFY_WORKFLOWS_JSON);
    } catch {
      console.error("Invalid DIFY_WORKFLOWS_JSON");
    }
  }
  const file = process.env.DIFY_WORKFLOWS_FILE || path.join(root, "config", "workflows.json");
  if (existsSync(file)) {
    try {
      return JSON.parse(readFileSync(file, "utf8"));
    } catch (error) {
      console.error(`Failed to read ${file}`, error);
    }
  }
  return SAMPLE;
}

function getBaseUrl() {
  return (process.env.DIFY_API_BASE_URL || "https://api.dify.ai/v1").replace(/\/$/, "");
}

function getConsoleUrl() {
  return (process.env.DIFY_CONSOLE_URL || "https://cloud.dify.ai").replace(/\/$/, "");
}

function sse(payload) {
  return `data: ${JSON.stringify(payload)}\n\n`;
}

async function streamMock(workflow, query, write) {
  const conversationId = `mock-conv-${workflow.id}`;
  write(sse({ event: "workflow_started", conversation_id: conversationId }));
  write(
    sse({
      event: "node_started",
      conversation_id: conversationId,
      data: { title: workflow.name },
    }),
  );
  const answer = [
    `**${workflow.name}** (sample data)`,
    "",
    `You asked: “${query.trim()}”`,
    "",
    "Scaffolded with create-dddfe. Configure a Dify App API key to go live.",
  ].join("\n");
  for (let i = 0; i < answer.length; i += 28) {
    write(
      sse({
        event: workflow.mode === "agent" ? "agent_message" : "message",
        conversation_id: conversationId,
        answer: answer.slice(i, i + 28),
      }),
    );
    await new Promise((r) => setTimeout(r, 20));
  }
  write(sse({ event: "message_end", conversation_id: conversationId }));
  write(
    sse({
      event: "workflow_finished",
      conversation_id: conversationId,
      data: { status: "succeeded" },
    }),
  );
}

export function createDifyApiMiddleware() {
  return async function difyApi(req, res, next) {
    const url = new URL(req.url || "/", "http://127.0.0.1");

    if (req.method === "GET" && url.pathname === "/api/workflows") {
      const workflows = loadWorkflows().map(({ apiKey, ...rest }) => ({
        ...rest,
        available: Boolean(apiKey),
      }));
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          workflows,
          consoleUrl: getConsoleUrl(),
          mockFallback: workflows.every((w) => !w.available),
        }),
      );
      return;
    }

    if (req.method === "POST" && url.pathname === "/api/chat") {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      let body;
      try {
        body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
      } catch {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: "Invalid JSON" }));
        return;
      }
      const workflow = loadWorkflows().find((item) => item.id === body.workflowId);
      if (!workflow || !body.query?.trim()) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: "workflowId and query required" }));
        return;
      }

      res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      });

      const write = (chunk) => res.write(chunk);
      const mock = !workflow.apiKey || process.env.DIFY_FORCE_MOCK === "1";

      try {
        if (mock) {
          await streamMock(workflow, body.query, write);
        } else {
          const upstream = await fetch(`${getBaseUrl()}/chat-messages`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${workflow.apiKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              inputs: {},
              query: body.query,
              response_mode: "streaming",
              conversation_id: body.conversationId || "",
              user: body.user || "dddfe-chat",
            }),
          });
          if (!upstream.ok || !upstream.body) {
            const text = await upstream.text();
            write(sse({ event: "error", message: text || upstream.statusText }));
          } else {
            for await (const chunk of upstream.body) {
              res.write(chunk);
            }
          }
        }
      } catch (error) {
        write(
          sse({
            event: "error",
            message: error instanceof Error ? error.message : "Chat failed",
          }),
        );
      } finally {
        res.end();
      }
      return;
    }

    next();
  };
}
