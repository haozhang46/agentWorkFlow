import { describe, expect, it, vi } from "vitest";
import { RequestQueue } from "./RequestQueue";
import { enqueueSseJson, readSseJsonStream } from "./sseRequest";

function sseBody(frames: string[]) {
  const text = frames.map((f) => `data: ${f}\n\n`).join("");
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(text));
      controller.close();
    },
  });
}

describe("readSseJsonStream", () => {
  it("parses JSON data frames", async () => {
    const events: unknown[] = [];
    const response = new Response(
      sseBody([JSON.stringify({ event: "message", answer: "hi" }), "[DONE]"]),
      { headers: { "Content-Type": "text/event-stream" } },
    );
    await readSseJsonStream(response, (data) => events.push(data));
    expect(events).toEqual([{ event: "message", answer: "hi" }]);
  });
});

describe("enqueueSseJson", () => {
  it("runs SSE fetch through the queue with Accept header", async () => {
    const queue = new RequestQueue();
    const events: Array<{ answer?: string }> = [];
    const fetchMock = vi.fn(async () => {
      return new Response(sseBody([JSON.stringify({ event: "message", answer: "ok" })]), {
        status: 200,
        headers: { "Content-Type": "text/event-stream" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    await enqueueSseJson(
      queue,
      {
        url: "/api/chat",
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: "ping" }),
        key: "chat:stream:demo",
      },
      (data) => events.push(data as { answer?: string }),
    );

    expect(events).toEqual([{ event: "message", answer: "ok" }]);
    expect(fetchMock).toHaveBeenCalledOnce();
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(headers.get("Accept")).toBe("text/event-stream");
    expect(init.method).toBe("POST");

    vi.unstubAllGlobals();
    queue.dispose();
  });

  it("surfaces JSON error bodies when response is not ok", async () => {
    const queue = new RequestQueue();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        return new Response(JSON.stringify({ error: "workflowId required" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }),
    );

    await expect(
      enqueueSseJson(queue, { url: "/api/chat", method: "POST" }, () => undefined),
    ).rejects.toThrow(/workflowId required/);

    vi.unstubAllGlobals();
    queue.dispose();
  });
});
