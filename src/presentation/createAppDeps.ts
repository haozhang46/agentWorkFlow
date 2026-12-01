import { requestQueue } from "../infrastructure/queue/RequestQueue";
import { createAuthDeps } from "./auth/createAuthDeps";
import { createChatDeps } from "./pages/chat/createChatDeps";
import { createDeps as createOrderDeps } from "./pages/order/createDeps";

export function createAppDeps() {
  return {
    auth: createAuthDeps(requestQueue),
    order: createOrderDeps(requestQueue),
    chat: createChatDeps(requestQueue),
    dispose() {
      requestQueue.dispose();
    },
  };
}

export type AppDeps = ReturnType<typeof createAppDeps>;
