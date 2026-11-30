import type { WorkflowConfig } from "@/lib/dify/types"

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function streamMockReply(
  workflow: WorkflowConfig,
  query: string,
  write: (payload: Record<string, unknown>) => void
) {
  const conversationId = `mock-conv-${workflow.id}`
  const messageId = `mock-msg-${Date.now()}`
  const taskId = `mock-task-${Date.now()}`

  write({
    event: "workflow_started",
    task_id: taskId,
    message_id: messageId,
    conversation_id: conversationId,
    data: {
      id: "mock-run",
      workflow_id: workflow.id,
      inputs: {},
    },
  })

  write({
    event: "node_started",
    task_id: taskId,
    message_id: messageId,
    conversation_id: conversationId,
    data: {
      node_id: "llm",
      node_type: "llm",
      title: workflow.name,
      index: 1,
    },
  })

  const answer = [
    `**${workflow.name}** (sample data)`,
    "",
    `You asked: “${query.trim()}”`,
    "",
    "Dify is not connected yet, so this reply is mocked for the chat UI.",
    "Start the Docker stack, publish a Chatflow/Agent in Dify, then put its API key in `config/workflows.json`.",
    "",
    "Workflow editing stays in the Dify console — this app only selects a workflow and chats with it.",
  ].join("\n")

  for (let index = 0; index < answer.length; index += 24) {
    const chunk = answer.slice(index, index + 24)
    write({
      event: workflow.mode === "agent" ? "agent_message" : "message",
      task_id: taskId,
      message_id: messageId,
      conversation_id: conversationId,
      answer: chunk,
    })
    await sleep(28)
  }

  write({
    event: "node_finished",
    task_id: taskId,
    message_id: messageId,
    conversation_id: conversationId,
    data: {
      node_id: "llm",
      status: "succeeded",
      title: workflow.name,
    },
  })

  write({
    event: "message_end",
    task_id: taskId,
    message_id: messageId,
    conversation_id: conversationId,
    metadata: { usage: { total_tokens: 42, latency: 0.8 } },
  })

  write({
    event: "workflow_finished",
    task_id: taskId,
    message_id: messageId,
    conversation_id: conversationId,
    data: { status: "succeeded", total_tokens: 42 },
  })
}
