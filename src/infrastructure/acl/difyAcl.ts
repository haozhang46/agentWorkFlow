import type { ChatStreamEvent } from "../../application/ports/DifyChatGateway";

/**
 * Upstream Dify /proxy SSE payload. Names belong to that system.
 * Domain and application ports never see this type.
 */
export type DifySsePayload = {
  event?: string;
  answer?: string;
  conversation_id?: string;
  message?: string;
  data?: {
    title?: string;
    status?: string;
  };
};

/** Translate one SSE JSON object into port/domain language. */
export function difySseToChatEvent(payload: DifySsePayload): ChatStreamEvent {
  return {
    event: typeof payload.event === "string" ? payload.event : "message",
    answer: payload.answer,
    conversationId: payload.conversation_id,
    message: payload.message,
    data: payload.data
      ? {
          title: payload.data.title,
          status: payload.data.status,
        }
      : undefined,
  };
}
