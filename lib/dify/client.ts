import { getDifyBaseUrl } from "@/lib/dify/config"
import type { WorkflowConfig } from "@/lib/dify/types"

export async function sendDifyChatMessage(options: {
  workflow: WorkflowConfig
  query: string
  conversationId?: string
  user: string
  inputs?: Record<string, unknown>
  signal?: AbortSignal
}) {
  const { workflow, query, conversationId, user, inputs, signal } = options
  const response = await fetch(`${getDifyBaseUrl()}/chat-messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${workflow.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      inputs: inputs ?? {},
      query,
      response_mode: "streaming",
      conversation_id: conversationId || "",
      user,
    }),
    signal,
  })

  if (!response.ok) {
    const text = await response.text()
    throw new Error(
      `Dify chat failed (${response.status}): ${text || response.statusText}`
    )
  }

  return response
}

export async function stopDifyTask(options: {
  workflow: WorkflowConfig
  taskId: string
  user: string
}) {
  const { workflow, taskId, user } = options
  await fetch(`${getDifyBaseUrl()}/chat-messages/${taskId}/stop`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${workflow.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ user }),
  })
}
