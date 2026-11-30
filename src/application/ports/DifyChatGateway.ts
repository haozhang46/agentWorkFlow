export type ChatStreamEvent = {
  event: string;
  answer?: string;
  conversation_id?: string;
  message?: string;
  data?: {
    title?: string;
    status?: string;
  };
};

export type SendChatMessageInput = {
  workflowId: string;
  query: string;
  conversationId?: string;
  signal?: AbortSignal;
};

export type DifyChatGateway = {
  streamMessage(
    input: SendChatMessageInput,
    onEvent: (event: ChatStreamEvent) => void,
  ): Promise<void>;
};
