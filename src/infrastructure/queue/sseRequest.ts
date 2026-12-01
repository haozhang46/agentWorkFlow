import type { EnqueueOptions, RequestQueue } from "./RequestQueue";

export type SseRequestInit = {
  url: string;
  method?: string;
  headers?: HeadersInit;
  body?: BodyInit | null;
  key?: string;
  signal?: AbortSignal;
};

/**
 * POST/GET an SSE (`text/event-stream`) response through `RequestQueue.enqueue`.
 * EventSource only supports GET; chat/Dify needs POST + body, so this is the
 * shared path for streaming requests (latest-wins via `key`).
 */
export function enqueueSseJson<T>(
  queue: RequestQueue,
  init: SseRequestInit,
  onEvent: (data: T) => void,
): Promise<void> {
  const options: EnqueueOptions = {
    key: init.key,
    signal: init.signal,
  };

  return queue.enqueue(async function runSseRequest(qSignal) {
    const headers = new Headers(init.headers);
    if (!headers.has("Accept")) {
      headers.set("Accept", "text/event-stream");
    }

    const response = await fetch(init.url, {
      method: init.method ?? "GET",
      headers,
      body: init.body,
      signal: qSignal,
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      throw new Error(payload?.error || `SSE request failed (${response.status})`);
    }

    await readSseJsonStream(response, onEvent);
  }, options);
}

/** Parse `data: {...}` SSE frames from a fetch Response body. */
export async function readSseJsonStream<T>(
  response: Response,
  onEvent: (data: T) => void,
): Promise<void> {
  if (!response.body) {
    throw new Error("Empty SSE response body");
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
          onEvent(JSON.parse(data) as T);
        } catch {
          // ignore keep-alive / partial JSON
        }
      }
    }
  }
}
