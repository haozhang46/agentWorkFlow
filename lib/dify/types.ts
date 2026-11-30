export type WorkflowMode = "chat" | "chatflow" | "agent" | "workflow"

export type WorkflowConfig = {
  id: string
  name: string
  description: string
  mode: WorkflowMode
  apiKey: string
}

export type PublicWorkflow = Omit<WorkflowConfig, "apiKey"> & {
  available: boolean
}

export type ChatMessage = {
  id: string
  role: "user" | "assistant" | "system"
  content: string
  createdAt: number
  status?: "streaming" | "complete" | "error"
  meta?: {
    nodeTitle?: string
    thought?: string
  }
}

export type ChatRequestBody = {
  workflowId: string
  query: string
  conversationId?: string
  user?: string
  inputs?: Record<string, unknown>
}
