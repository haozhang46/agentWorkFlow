import { createHttpDifyChatGateway } from "../../../infrastructure/dify/HttpDifyChatGateway";
import { createHttpWorkflowCatalog } from "../../../infrastructure/dify/HttpWorkflowCatalog";

export function createChatDeps() {
  return {
    catalog: createHttpWorkflowCatalog(),
    chat: createHttpDifyChatGateway(),
  };
}

export type ChatDeps = ReturnType<typeof createChatDeps>;
