"use client"

import {
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from "react"
import { ArrowUp, Square } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

type PromptInputProps = {
  disabled?: boolean
  streaming?: boolean
  placeholder?: string
  onSubmit: (value: string) => void
  onStop?: () => void
  className?: string
}

export function PromptInput({
  disabled,
  streaming,
  placeholder = "Message the selected workflow…",
  onSubmit,
  onStop,
  className,
}: PromptInputProps) {
  const [value, setValue] = useState("")
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    node.style.height = "0px"
    node.style.height = `${Math.min(node.scrollHeight, 180)}px`
  }, [value])

  function submit() {
    const next = value.trim()
    if (!next || disabled || streaming) return
    onSubmit(next)
    setValue("")
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    submit()
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault()
      submit()
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "rounded-2xl border border-neutral-alpha-16 bg-white/90 p-2 shadow-sm backdrop-blur",
        className
      )}
    >
      <Textarea
        ref={ref}
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={handleKeyDown}
        rows={1}
        className="min-h-12 resize-none border-0 bg-transparent px-3 py-2 shadow-none focus-visible:ring-0"
      />
      <div className="flex items-center justify-between gap-3 px-2 pb-1 pt-1">
        <p className="text-xs text-disabled">
          Enter to send · Shift+Enter for a new line
        </p>
        {streaming ? (
          <Button
            type="button"
            size="sm"
            variant="neutral-solid"
            appearance="outline"
            onClick={onStop}
          >
            <Square className="size-3.5 fill-current" />
            Stop
          </Button>
        ) : (
          <Button
            type="submit"
            size="sm"
            variant="primary"
            appearance="solid"
            disabled={disabled || !value.trim()}
          >
            <ArrowUp className="size-4" />
            Send
          </Button>
        )}
      </div>
    </form>
  )
}
