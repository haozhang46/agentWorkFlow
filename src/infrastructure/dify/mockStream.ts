import type { ChatStreamEvent } from "../../application/ports/DifyChatGateway";
import type { WorkflowSummary } from "../../domain/chat";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function streamMockReply(
  workflow: WorkflowSummary,
  query: string,
  onEvent: (event: ChatStreamEvent) => void,
  signal?: AbortSignal,
) {
  const conversationId = `mock-conv-${workflow.id}`;
  onEvent({
    event: "workflow_started",
    conversation_id: conversationId,
  });
  onEvent({
    event: "node_started",
    conversation_id: conversationId,
    data: { title: workflow.name },
  });

  const answer = [
    `**${workflow.name}** (sample data)`,
    "",
    `You asked: “${query.trim()}”`,
    "",
    "This UI was scaffolded with **create-dddfe**.",
    "Dify is offline or the workflow has no API key, so this reply is mocked.",
    "Put a Dify App API key in `config/workflows.json` and set `DIFY_API_BASE_URL`.",
  ].join("\n");

  for (let index = 0; index < answer.length; index += 28) {
    if (signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }
    onEvent({
      event: workflow.mode === "agent" ? "agent_message" : "message",
      conversation_id: conversationId,
      answer: answer.slice(index, index + 28),
    });
    await sleep(24);
  }

  onEvent({
    event: "node_finished",
    conversation_id: conversationId,
    data: { status: "succeeded", title: workflow.name },
  });
  onEvent({ event: "message_end", conversation_id: conversationId });
  onEvent({
    event: "workflow_finished",
    conversation_id: conversationId,
    data: { status: "succeeded" },
  });
}
