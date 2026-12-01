import type { ChatStreamEvent, DifyChatGateway } from "../../application/ports/DifyChatGateway";
import type { RequestQueue } from "../queue/RequestQueue";

async function readSseStream(response: Response, onEvent: (event: ChatStreamEvent) => void) {
  if (!response.body) {
    throw new Error("Empty response body");
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() ?? "";
    for (const chunk of chunks) {
      for (const line of chunk.split("\n")) {
        const trimmed = line.trimEnd();
        if (!trimmed.startsWith("data:")) continue;
        const data = trimmed.replace(/^data:\s?/, "");
        if (!data || data === "[DONE]") continue;
        try {
          onEvent(JSON.parse(data) as ChatStreamEvent);
        } catch {
          // ignore keep-alive / partial JSON
        }
      }
    }
  }
}

export function createHttpDifyChatGateway(queue: RequestQueue, baseUrl = ""): DifyChatGateway {
  return {
    streamMessage(input, onEvent) {
      return queue.enqueue(
        async function streamChat(qSignal) {
          const response = await fetch(`${baseUrl}/api/chat`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: qSignal,
            body: JSON.stringify({
              workflowId: input.workflowId,
              query: input.query,
              conversationId: input.conversationId,
            }),
          });
          if (!response.ok) {
            const payload = (await response.json().catch(() => null)) as {
              error?: string;
            } | null;
            throw new Error(payload?.error || `Chat failed (${response.status})`);
          }
          await readSseStream(response, onEvent);
        },
        {
          key: `chat:stream:${input.workflowId}`,
          signal: input.signal,
        },
      );
    },
  };
}
