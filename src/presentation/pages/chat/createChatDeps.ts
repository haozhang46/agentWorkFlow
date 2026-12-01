import { createHttpDifyChatGateway } from "../../../infrastructure/dify/HttpDifyChatGateway";
import { createHttpWorkflowCatalog } from "../../../infrastructure/dify/HttpWorkflowCatalog";
import type { RequestQueue } from "../../../infrastructure/queue/RequestQueue";

export function createChatDeps(queue: RequestQueue) {
  return {
    catalog: createHttpWorkflowCatalog(queue),
    chat: createHttpDifyChatGateway(queue),
  };
}

export type ChatDeps = ReturnType<typeof createChatDeps>;
