"use client"

import { useEffect, useState } from "react"
import { MessageSquarePlus, Sparkles } from "lucide-react"

import { ChatConversation } from "@/components/chat/chat-conversation"
import { ChatMessage } from "@/components/chat/chat-message"
import { PromptInput } from "@/components/chat/prompt-input"
import { WorkflowPicker } from "@/components/chat/workflow-picker"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useDifyChat } from "@/hooks/use-dify-chat"
import type { PublicWorkflow } from "@/lib/dify/types"

type WorkflowsResponse = {
  workflows: PublicWorkflow[]
  consoleUrl: string
  mockFallback: boolean
}

export function ChatPanel() {
  const [workflows, setWorkflows] = useState<PublicWorkflow[]>([])
  const [consoleUrl, setConsoleUrl] = useState("http://127.0.0.1")
  const [loadingWorkflows, setLoadingWorkflows] = useState(true)
  const [workflowId, setWorkflowId] = useState<string>()
  const [loadError, setLoadError] = useState<string | null>(null)

  const {
    messages,
    streaming,
    error,
    activeNode,
    send,
    stop,
    reset,
  } = useDifyChat(workflowId)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoadingWorkflows(true)
      setLoadError(null)
      try {
        const response = await fetch("/api/workflows")
        if (!response.ok) throw new Error("Failed to load workflows")
        const data = (await response.json()) as WorkflowsResponse
        if (cancelled) return
        setWorkflows(data.workflows)
        setConsoleUrl(data.consoleUrl)
        setWorkflowId((current) => current ?? data.workflows[0]?.id)
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error ? err.message : "Could not load workflows"
          )
        }
      } finally {
        if (!cancelled) setLoadingWorkflows(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [])

  const selected = workflows.find((workflow) => workflow.id === workflowId)

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
      <aside className="flex w-full shrink-0 flex-col gap-4 border-b border-neutral-alpha-16 bg-white/40 p-4 backdrop-blur lg:w-80 lg:border-b-0 lg:border-r">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-[0.18em] text-primary-700 uppercase">
            Dify Chat
          </p>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-strongest">
            Workflow chat desk
          </h1>
          <p className="text-sm leading-6 text-body">
            Select a published workflow, then talk to it. Graph editing lives in
            Dify.
          </p>
        </div>

        <WorkflowPicker
          workflows={workflows}
          value={workflowId}
          consoleUrl={consoleUrl}
          loading={loadingWorkflows}
          onChange={(id) => {
            setWorkflowId(id)
            reset()
          }}
        />

        <div className="mt-auto space-y-3">
          {loadError ? (
            <p className="rounded-xl bg-error-weak px-3 py-2 text-sm text-error-base">
              {loadError}
            </p>
          ) : null}
          <Button
            type="button"
            variant="neutral-light"
            appearance="outline"
            size="sm"
            className="w-full"
            onClick={reset}
            disabled={messages.length === 0 && !streaming}
          >
            <MessageSquarePlus className="size-4" />
            New conversation
          </Button>
        </div>
      </aside>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-neutral-alpha-16 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-strongest">
              {selected?.name ?? "No workflow selected"}
            </p>
            <p className="truncate text-xs text-disabled">
              {activeNode
                ? `Running: ${activeNode}`
                : selected?.available
                  ? "Connected to Dify Service API"
                  : "Sample data mode — configure an API key to go live"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {streaming ? <Spinner size="sm" variant="info" /> : null}
            <Badge
              variant={selected?.available ? "success" : "neutral"}
              appearance="soft"
            >
              {selected?.available ? "live" : "sample"}
            </Badge>
          </div>
        </header>

        <ChatConversation>
          {messages.length === 0 ? (
            <EmptyState
              workflowName={selected?.name}
              onSuggestion={(prompt) => void send(prompt)}
              disabled={!workflowId || streaming}
            />
          ) : (
            messages.map((message) =>
              message.role === "user" ? (
                <ChatMessage.User key={message.id}>
                  <ChatMessage.Bubble>
                    <ChatMessage.Content>{message.content}</ChatMessage.Content>
                  </ChatMessage.Bubble>
                </ChatMessage.User>
              ) : (
                <ChatMessage.Assistant key={message.id}>
                  <ChatMessage.Avatar label="AI" />
                  <ChatMessage.Body>
                    <div className="rounded-2xl border border-neutral-alpha-16 bg-white/90 px-4 py-3 shadow-sm">
                      {message.content ? (
                        <ChatMessage.Content markdown>
                          {message.content}
                        </ChatMessage.Content>
                      ) : (
                        <div className="flex items-center gap-2 text-sm text-disabled">
                          <Spinner size="sm" variant="info" />
                          Thinking…
                        </div>
                      )}
                    </div>
                    {message.status === "error" ? (
                      <ChatMessage.Meta>Failed to complete</ChatMessage.Meta>
                    ) : null}
                  </ChatMessage.Body>
                </ChatMessage.Assistant>
              )
            )
          )}
        </ChatConversation>

        <div className="border-t border-neutral-alpha-16 px-4 py-4 sm:px-6">
          {error ? (
            <p className="mb-3 rounded-xl bg-error-weak px-3 py-2 text-sm text-error-base">
              {error}
            </p>
          ) : null}
          <PromptInput
            disabled={!workflowId}
            streaming={streaming}
            onSubmit={(value) => void send(value)}
            onStop={stop}
          />
        </div>
      </section>
    </div>
  )
}

function EmptyState({
  workflowName,
  onSuggestion,
  disabled,
}: {
  workflowName?: string
  onSuggestion: (prompt: string) => void
  disabled?: boolean
}) {
  const suggestions = [
    "What can this workflow do?",
    "Summarize the last customer ticket in one paragraph.",
    "Draft a short status update for the team.",
  ]

  return (
    <div className="flex flex-col items-start gap-5 py-10">
      <div className="inline-flex size-12 items-center justify-center rounded-2xl bg-primary-alpha-16 text-primary-700">
        <Sparkles className="size-5" />
      </div>
      <div className="space-y-2">
        <h2 className="font-display text-xl font-semibold text-strongest">
          {workflowName
            ? `Chat with ${workflowName}`
            : "Choose a workflow to begin"}
        </h2>
        <p className="max-w-lg text-sm leading-6 text-body">
          Messages stream from Dify. Keep workflow design in the Dify editor;
          this desk is only for selection and conversation.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {suggestions.map((suggestion) => (
          <Button
            key={suggestion}
            type="button"
            size="sm"
            variant="neutral-light"
            appearance="outline"
            disabled={disabled}
            onClick={() => onSuggestion(suggestion)}
          >
            {suggestion}
          </Button>
        ))}
      </div>
    </div>
  )
}
