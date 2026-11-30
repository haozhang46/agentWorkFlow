import {
  getWorkflow,
  isMockMode,
} from "@/lib/dify/config"
import { sendDifyChatMessage } from "@/lib/dify/client"
import { streamMockReply } from "@/lib/dify/mock"
import type { ChatRequestBody } from "@/lib/dify/types"

function sseEncode(payload: Record<string, unknown>) {
  return `data: ${JSON.stringify(payload)}\n\n`
}

export async function POST(request: Request) {
  let body: ChatRequestBody
  try {
    body = (await request.json()) as ChatRequestBody
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 })
  }

  if (!body.workflowId || !body.query?.trim()) {
    return Response.json(
      { error: "workflowId and query are required" },
      { status: 400 }
    )
  }

  const workflow = getWorkflow(body.workflowId)
  if (!workflow) {
    return Response.json({ error: "Unknown workflow" }, { status: 404 })
  }

  const user = body.user || "dify-chat-ui"
  const encoder = new TextEncoder()

  if (isMockMode(workflow)) {
    const stream = new ReadableStream({
      async start(controller) {
        const write = (payload: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(sseEncode(payload)))
        }
        try {
          await streamMockReply(workflow, body.query, write)
        } catch (error) {
          write({
            event: "error",
            message:
              error instanceof Error ? error.message : "Mock stream failed",
          })
        } finally {
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    })
  }

  try {
    const upstream = await sendDifyChatMessage({
      workflow,
      query: body.query,
      conversationId: body.conversationId,
      user,
      inputs: body.inputs,
      signal: request.signal,
    })

    if (!upstream.body) {
      return Response.json(
        { error: "Dify returned an empty body" },
        { status: 502 }
      )
    }

    return new Response(upstream.body, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    })
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to reach Dify",
      },
      { status: 502 }
    )
  }
}
