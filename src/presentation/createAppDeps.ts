import { requestQueue } from "../infrastructure/queue/RequestQueue";
import { createChatDeps } from "./pages/chat/createChatDeps";

export function createAppDeps() {
  return {
    chat: createChatDeps(requestQueue),
    dispose() {
      requestQueue.dispose();
    },
  };
}

export type AppDeps = ReturnType<typeof createAppDeps>;
