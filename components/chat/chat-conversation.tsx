"use client"

import {
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react"
import { ArrowDown } from "lucide-react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type ChatConversationProps = {
  children: ReactNode
  className?: string
}

export function ChatConversation({ children, className }: ChatConversationProps) {
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [pinned, setPinned] = useState(true)
  const [showJump, setShowJump] = useState(false)

  const stickToBottom = useCallback(() => {
    const node = scrollerRef.current
    if (!node) return
    node.scrollTop = node.scrollHeight
  }, [])

  useEffect(() => {
    if (pinned) stickToBottom()
  }, [children, pinned, stickToBottom])

  return (
    <div className={cn("relative min-h-0 flex-1", className)}>
      <div
        ref={scrollerRef}
        className="h-full overflow-y-auto px-4 py-6 sm:px-6"
        onScroll={(event) => {
          const target = event.currentTarget
          const distance =
            target.scrollHeight - target.scrollTop - target.clientHeight
          const atBottom = distance < 48
          setPinned(atBottom)
          setShowJump(!atBottom)
        }}
      >
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
          {children}
        </div>
      </div>

      {showJump ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
          <Button
            type="button"
            size="sm"
            variant="neutral-solid"
            appearance="outline"
            className="pointer-events-auto shadow-md"
            onClick={() => {
              setPinned(true)
              stickToBottom()
              setShowJump(false)
            }}
          >
            <ArrowDown className="size-4" />
            Jump to latest
          </Button>
        </div>
      ) : null}
    </div>
  )
}
