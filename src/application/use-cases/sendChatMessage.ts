import { createMessageId, type ChatMessage, type ChatThread } from "../../domain/chat";
import type { ChatStreamEvent, DifyChatGateway } from "../ports/DifyChatGateway";

export type SendChatMessageHandlers = {
  onUserMessage: (message: ChatMessage) => void;
  onAssistantStart: (message: ChatMessage) => void;
  onAssistantDelta: (assistantId: string, content: string, replace: boolean) => void;
  onAssistantStatus: (assistantId: string, status: ChatMessage["status"]) => void;
  onConversationId: (conversationId: string) => void;
  onActiveNode: (title: string | null) => void;
  onError: (message: string) => void;
};

export async function sendChatMessage(
  gateway: DifyChatGateway,
  thread: ChatThread,
  query: string,
  handlers: SendChatMessageHandlers,
  signal?: AbortSignal,
): Promise<void> {
  if (!thread.workflowId) {
    handlers.onError("Select a workflow first");
    return;
  }

  const trimmed = query.trim();
  if (!trimmed) return;

  const userMessage: ChatMessage = {
    id: createMessageId("user"),
    role: "user",
    content: trimmed,
    createdAt: Date.now(),
    status: "complete",
  };
  handlers.onUserMessage(userMessage);

  const assistantId = createMessageId("assistant");
  handlers.onAssistantStart({
    id: assistantId,
    role: "assistant",
    content: "",
    createdAt: Date.now(),
    status: "streaming",
  });

  let sawAgentMessage = false;

  try {
    await gateway.streamMessage(
      {
        workflowId: thread.workflowId,
        query: trimmed,
        conversationId: thread.conversationId ?? undefined,
        signal,
      },
      (event: ChatStreamEvent) => {
        const type = event.event;
        if (event.conversation_id) {
          handlers.onConversationId(event.conversation_id);
        }
        if (type === "node_started") {
          handlers.onActiveNode(event.data?.title ?? "Running…");
        }
        if (type === "node_finished" || type === "workflow_finished") {
          handlers.onActiveNode(null);
        }
        if (type === "agent_message") {
          sawAgentMessage = true;
          if (event.answer) {
            handlers.onAssistantDelta(assistantId, event.answer, false);
          }
        }
        if (type === "message") {
          if (event.answer) {
            handlers.onAssistantDelta(assistantId, event.answer, sawAgentMessage);
          }
        }
        if (type === "message_replace" && event.answer != null) {
          handlers.onAssistantDelta(assistantId, event.answer, true);
        }
        if (type === "error") {
          throw new Error(event.message ?? "Dify stream error");
        }
        if (type === "message_end" || type === "workflow_finished") {
          handlers.onAssistantStatus(assistantId, "complete");
        }
      },
    );
    handlers.onAssistantStatus(assistantId, "complete");
  } catch (error) {
    if ((error as Error).name === "AbortError") {
      handlers.onAssistantStatus(assistantId, "complete");
      return;
    }
    const message = error instanceof Error ? error.message : "Chat failed";
    handlers.onError(message);
    handlers.onAssistantStatus(assistantId, "error");
  }
}
