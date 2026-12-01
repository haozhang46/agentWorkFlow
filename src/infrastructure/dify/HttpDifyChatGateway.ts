import type { ChatStreamEvent, DifyChatGateway } from "../../application/ports/DifyChatGateway";
import type { RequestQueue } from "../queue/RequestQueue";
import { enqueueSseJson } from "../queue/sseRequest";

export function createHttpDifyChatGateway(queue: RequestQueue, baseUrl = ""): DifyChatGateway {
  return {
    streamMessage(input, onEvent) {
      return enqueueSseJson<ChatStreamEvent>(
        queue,
        {
          url: `${baseUrl}/api/chat`,
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            workflowId: input.workflowId,
            query: input.query,
            conversationId: input.conversationId,
          }),
          key: `chat:stream:${input.workflowId}`,
          signal: input.signal,
        },
        onEvent,
      );
    },
  };
}
