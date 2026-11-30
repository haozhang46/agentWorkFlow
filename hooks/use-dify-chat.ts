"use client"

import { useCallback, useRef, useState } from "react"

import type { ChatMessage } from "@/lib/dify/types"

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

async function readSseStream(
  response: Response,
  onEvent: (payload: Record<string, unknown>) => void
) {
  if (!response.body) {
    throw new Error("Empty response body")
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    const chunks = buffer.split("\n\n")
    buffer = chunks.pop() ?? ""

    for (const chunk of chunks) {
      const lines = chunk
        .split("\n")
        .map((line) => line.trimEnd())
        .filter((line) => line.startsWith("data:"))

      for (const line of lines) {
        const data = line.replace(/^data:\s?/, "")
        if (!data || data === "[DONE]") continue
        try {
          onEvent(JSON.parse(data) as Record<string, unknown>)
        } catch {
          // Ignore keep-alive / malformed fragments.
        }
      }
    }
  }
}

export function useDifyChat(workflowId?: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [conversationId, setConversationId] = useState<string>()
  const [streaming, setStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeNode, setActiveNode] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const assistantIdRef = useRef<string | null>(null)

  const reset = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    assistantIdRef.current = null
    setMessages([])
    setConversationId(undefined)
    setStreaming(false)
    setError(null)
    setActiveNode(null)
  }, [])

  const stop = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setStreaming(false)
    setActiveNode(null)
    const assistantId = assistantIdRef.current
    if (assistantId) {
      setMessages((prev) =>
        prev.map((message) =>
          message.id === assistantId
            ? { ...message, status: "complete" }
            : message
        )
      )
    }
  }, [])

  const send = useCallback(
    async (query: string) => {
      if (!workflowId || !query.trim() || streaming) return

      setError(null)
      setStreaming(true)
      setActiveNode(null)

      const userMessage: ChatMessage = {
        id: createId("user"),
        role: "user",
        content: query.trim(),
        createdAt: Date.now(),
        status: "complete",
      }

      const assistantId = createId("assistant")
      assistantIdRef.current = assistantId
      const assistantMessage: ChatMessage = {
        id: assistantId,
        role: "assistant",
        content: "",
        createdAt: Date.now(),
        status: "streaming",
      }

      setMessages((prev) => [...prev, userMessage, assistantMessage])

      const controller = new AbortController()
      abortRef.current = controller

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            workflowId,
            query: query.trim(),
            conversationId,
          }),
        })

        if (!response.ok) {
          const payload = (await response.json().catch(() => null)) as {
            error?: string
          } | null
          throw new Error(payload?.error || `Chat failed (${response.status})`)
        }

        let sawAgentMessage = false

        await readSseStream(response, (event) => {
          const type = String(event.event ?? "")
          if (event.conversation_id) {
            setConversationId(String(event.conversation_id))
          }

          if (type === "node_started") {
            const data = event.data as { title?: string } | undefined
            setActiveNode(data?.title || "Running node…")
          }

          if (type === "node_finished" || type === "workflow_finished") {
            setActiveNode(null)
          }

          if (type === "agent_message") {
            sawAgentMessage = true
            const chunk = String(event.answer ?? "")
            if (!chunk) return
            setMessages((prev) =>
              prev.map((message) =>
                message.id === assistantId
                  ? { ...message, content: message.content + chunk }
                  : message
              )
            )
          }

          if (type === "message") {
            const chunk = String(event.answer ?? "")
            if (!chunk) return
            setMessages((prev) =>
              prev.map((message) =>
                message.id === assistantId
                  ? {
                      ...message,
                      // Agent apps close with a full `message` — replace, don't append.
                      content: sawAgentMessage
                        ? chunk
                        : message.content + chunk,
                    }
                  : message
              )
            )
          }

          if (type === "message_replace") {
            setMessages((prev) =>
              prev.map((message) =>
                message.id === assistantId
                  ? { ...message, content: String(event.answer ?? "") }
                  : message
              )
            )
          }

          if (type === "error") {
            throw new Error(String(event.message ?? "Dify stream error"))
          }

          if (type === "message_end" || type === "workflow_finished") {
            setMessages((prev) =>
              prev.map((message) =>
                message.id === assistantId
                  ? { ...message, status: "complete" }
                  : message
              )
            )
          }
        })
      } catch (err) {
        if ((err as Error).name === "AbortError") return
        const message =
          err instanceof Error ? err.message : "Failed to stream reply"
        setError(message)
        setMessages((prev) =>
          prev.map((item) =>
            item.id === assistantId
              ? {
                  ...item,
                  status: "error",
                  content: item.content || message,
                }
              : item
          )
        )
      } finally {
        setStreaming(false)
        setActiveNode(null)
        abortRef.current = null
      }
    },
    [conversationId, streaming, workflowId]
  )

  return {
    messages,
    conversationId,
    streaming,
    error,
    activeNode,
    send,
    stop,
    reset,
  }
}
