export type WorkflowMode = "chat" | "chatflow" | "agent" | "workflow";

export type WorkflowSummary = {
  id: string;
  name: string;
  description: string;
  mode: WorkflowMode;
  available: boolean;
};

export type ChatRole = "user" | "assistant" | "system";

export type ChatMessageStatus = "streaming" | "complete" | "error";

export type ChatMessage = {
  id: string;
  role: ChatRole;
  content: string;
  createdAt: number;
  status: ChatMessageStatus;
};

export type ChatThread = {
  workflowId: string | null;
  conversationId: string | null;
  messages: ChatMessage[];
  activeNode: string | null;
  error: string | null;
};

export function createChatThread(): ChatThread {
  return {
    workflowId: null,
    conversationId: null,
    messages: [],
    activeNode: null,
    error: null,
  };
}

export function createMessageId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
