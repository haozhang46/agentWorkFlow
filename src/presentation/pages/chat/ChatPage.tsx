import { useEffect, useMemo, useRef, useState } from "react";
import { listWorkflows } from "../../../application/use-cases/listWorkflows";
import { sendChatMessage } from "../../../application/use-cases/sendChatMessage";
import {
  createChatThread,
  type ChatMessage,
  type ChatThread,
  type WorkflowSummary,
} from "../../../domain/chat";
import { Avatar, AvatarFallback } from "../../components/base/Avatar";
import { Badge } from "../../components/base/Badge";
import { Button } from "../../components/base/Button";
import { Form } from "../../components/base/Form";
import { Input } from "../../components/base/Input";
import { ScrollArea } from "../../components/base/ScrollArea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/base/Select";
import { Separator } from "../../components/base/Separator";
import { Text } from "../../components/base/Text";
import { useAppDeps } from "../../AppDepsContext";
import { chatFormSchema } from "./chatFormSchema";
import "./chat.css";

export function ChatPage() {
  const { chat: chatDeps } = useAppDeps();
  const [workflows, setWorkflows] = useState<WorkflowSummary[]>([]);
  const [consoleUrl, setConsoleUrl] = useState("https://cloud.dify.ai");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [thread, setThread] = useState<ChatThread>(createChatThread);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const selected = useMemo(
    function findSelectedWorkflow() {
      return workflows.find((item) => item.id === thread.workflowId);
    },
    [thread.workflowId, workflows],
  );

  useEffect(
    function loadWorkflowCatalog() {
      let cancelled = false;
      void (async function fetchCatalog() {
        setLoading(true);
        setLoadError(null);
        try {
          const result = await listWorkflows(chatDeps.catalog);
          if (cancelled) return;
          setWorkflows(result.workflows);
          setConsoleUrl(result.consoleUrl);
          setThread(function setInitialWorkflow(prev) {
            return {
              ...prev,
              workflowId: prev.workflowId ?? result.workflows[0]?.id ?? null,
            };
          });
        } catch (error) {
          if (!cancelled) {
            setLoadError(error instanceof Error ? error.message : "Load failed");
          }
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();
      return function cancelCatalogLoad() {
        cancelled = true;
      };
    },
    [chatDeps.catalog],
  );

  useEffect(
    function scrollChatToBottom() {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    },
    [thread.messages, streaming],
  );

  function resetThread(workflowId: string | null = thread.workflowId) {
    abortRef.current?.abort();
    abortRef.current = null;
    setStreaming(false);
    setThread({
      ...createChatThread(),
      workflowId,
    });
  }

  async function onSend(query: string) {
    if (!query.trim() || streaming) return;
    setDraft("");
    setStreaming(true);
    const controller = new AbortController();
    abortRef.current = controller;

    await sendChatMessage(
      chatDeps.chat,
      thread,
      query,
      {
        onUserMessage: function appendUserMessage(message) {
          setThread(function withUser(prev) {
            return {
              ...prev,
              error: null,
              messages: [...prev.messages, message],
            };
          });
        },
        onAssistantStart: function appendAssistant(message) {
          setThread(function withAssistant(prev) {
            return {
              ...prev,
              messages: [...prev.messages, message],
            };
          });
        },
        onAssistantDelta: function patchAssistantDelta(assistantId, content, replace) {
          setThread(function withDelta(prev) {
            return {
              ...prev,
              messages: prev.messages.map(function mapDelta(message) {
                return message.id === assistantId
                  ? {
                      ...message,
                      content: replace ? content : message.content + content,
                    }
                  : message;
              }),
            };
          });
        },
        onAssistantStatus: function patchAssistantStatus(assistantId, status) {
          setThread(function withStatus(prev) {
            return {
              ...prev,
              messages: prev.messages.map(function mapStatus(message) {
                return message.id === assistantId ? { ...message, status } : message;
              }),
            };
          });
        },
        onConversationId: function patchConversationId(conversationId) {
          setThread(function withConversation(prev) {
            return { ...prev, conversationId };
          });
        },
        onActiveNode: function patchActiveNode(activeNode) {
          setThread(function withNode(prev) {
            return { ...prev, activeNode };
          });
        },
        onError: function patchError(error) {
          setThread(function withError(prev) {
            return { ...prev, error };
          });
        },
      },
      controller.signal,
    );

    setStreaming(false);
    abortRef.current = null;
  }

  return (
    <div className="chat-desk">
      <aside className="chat-desk__sidebar">
        <Text as="p" className="chat-desk__eyebrow">
          DDDFE · Dify
        </Text>
        <Text as="h1" className="chat-desk__title">
          Workflow chat desk
        </Text>
        <Text as="p" className="chat-desk__lead">
          Scaffolded with create-dddfe. Pick a published Dify workflow, then chat. Graph editing
          stays in Dify.
        </Text>

        <label className="chat-desk__label">
          <Text as="span">Workflow</Text>
          <Select
            value={thread.workflowId ?? undefined}
            disabled={loading || workflows.length === 0}
            onValueChange={function changeWorkflow(value) {
              resetThread(value || null);
            }}
          >
            <SelectTrigger aria-label="Workflow" className="chat-desk__select">
              <SelectValue placeholder={loading ? "Loading workflows…" : "Choose a workflow"} />
            </SelectTrigger>
            <SelectContent>
              {workflows.map(function renderWorkflowOption(workflow) {
                return (
                  <SelectItem key={workflow.id} value={workflow.id}>
                    {workflow.name}
                    {!workflow.available ? " (sample)" : ""}
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </label>

        {selected ? (
          <div className="chat-desk__meta">
            <div className="chat-desk__badges">
              <Badge variant="secondary">{selected.mode}</Badge>
              <Badge variant={selected.available ? "default" : "outline"}>
                {selected.available ? "live" : "sample"}
              </Badge>
            </div>
            <Text as="p" className="chat-desk__lead">
              {selected.description}
            </Text>
          </div>
        ) : null}

        <div className="chat-desk__actions">
          <Button
            variant="ghost"
            onClick={function openDifyConsole() {
              window.open(consoleUrl, "_blank", "noreferrer");
            }}
          >
            Open Dify
          </Button>
          <Button
            variant="ghost"
            disabled={thread.messages.length === 0 && !streaming}
            onClick={function startNewConversation() {
              resetThread();
            }}
          >
            New conversation
          </Button>
        </div>
        {loadError ? (
          <Text as="p" className="chat-desk__error">
            {loadError}
          </Text>
        ) : null}
      </aside>

      <Separator orientation="vertical" className="chat-desk__rail" />

      <section className="chat-desk__main">
        <header className="chat-desk__header">
          <div>
            <Text as="h2">{selected?.name ?? "No workflow"}</Text>
            <Text as="p" className="chat-desk__lead">
              {thread.activeNode
                ? `Running: ${thread.activeNode}`
                : selected?.available
                  ? "Connected to Dify Service API"
                  : "Sample data mode"}
            </Text>
          </div>
          {streaming ? <Badge>streaming</Badge> : null}
        </header>

        <Separator />

        <ScrollArea className="chat-desk__messages">
          <div className="chat-desk__messages-inner">
            {thread.messages.length === 0 ? (
              <EmptyState
                workflowName={selected?.name}
                disabled={!thread.workflowId || streaming}
                onSuggestion={function sendSuggestion(prompt) {
                  void onSend(prompt);
                }}
              />
            ) : (
              thread.messages.map(function renderMessage(message) {
                return <MessageBubble key={message.id} message={message} />;
              })
            )}
            <div ref={bottomRef} />
          </div>
        </ScrollArea>

        <Separator />

        <Form
          className="chat-desk__composer"
          values={{ draft }}
          schema={chatFormSchema}
          onCommit={function commitDraft(path, value) {
            if (path === "draft" && typeof value === "string") setDraft(value);
          }}
          onSubmit={function submitComposer() {
            void onSend(draft);
          }}
        >
          {function renderComposer(form) {
            return (
              <>
                {thread.error ? (
                  <Text as="p" className="chat-desk__error">
                    {thread.error}
                  </Text>
                ) : null}
                <Input
                  as="textarea"
                  rows={3}
                  value={form.values.draft}
                  disabled={!thread.workflowId}
                  placeholder="Message the selected workflow…"
                  onChange={function changeDraft(event) {
                    form.commit("draft", event.target.value);
                  }}
                  onKeyDown={function handleComposerKey(event) {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      form.submit();
                    }
                  }}
                />
                <div className="chat-desk__composer-actions">
                  <Text as="span" tone="muted">
                    Enter to send · Shift+Enter for newline
                  </Text>
                  {streaming ? (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={function stopStreaming() {
                        abortRef.current?.abort();
                      }}
                    >
                      Stop
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      disabled={!draft.trim() || !thread.workflowId}
                      onClick={function sendFromButton() {
                        form.submit();
                      }}
                    >
                      Send
                    </Button>
                  )}
                </div>
              </>
            );
          }}
        </Form>
      </section>
    </div>
  );
}

function EmptyState({
  workflowName,
  disabled,
  onSuggestion,
}: {
  workflowName?: string;
  disabled?: boolean;
  onSuggestion: (prompt: string) => void;
}) {
  const suggestions = [
    "What can this workflow do?",
    "Summarize the last customer ticket.",
    "Draft a short status update.",
  ];
  return (
    <div className="chat-desk__empty">
      <Text as="h2">{workflowName ? `Chat with ${workflowName}` : "Choose a workflow"}</Text>
      <Text as="p" className="chat-desk__lead">
        Messages stream through the Dify port. Domain rules stay out of the UI via create-dddfe
        layers.
      </Text>
      <div className="chat-desk__suggestions">
        {suggestions.map(function renderSuggestion(item) {
          return (
            <Button
              key={item}
              variant="ghost"
              disabled={disabled}
              onClick={function suggestPrompt() {
                onSuggestion(item);
              }}
            >
              {item}
            </Button>
          );
        })}
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  return (
    <div className={isUser ? "chat-bubble chat-bubble--user" : "chat-bubble"}>
      {!isUser ? (
        <Avatar>
          <AvatarFallback>AI</AvatarFallback>
        </Avatar>
      ) : null}
      <div className={isUser ? "chat-bubble__body chat-bubble__body--user" : "chat-bubble__body"}>
        <Text as="p" className="chat-bubble__content">
          {message.content || "Thinking…"}
        </Text>
      </div>
    </div>
  );
}
