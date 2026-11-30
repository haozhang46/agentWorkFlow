"use client"

import type { ReactNode } from "react"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

import { Avatar, AvatarText } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"

type ChatMessageProps = {
  from: "user" | "assistant"
  children?: ReactNode
  className?: string
}

function Root({ from, children, className }: ChatMessageProps) {
  return (
    <div
      data-from={from}
      className={cn(
        "flex w-full gap-3",
        from === "user" ? "justify-end" : "justify-start",
        className
      )}
    >
      {children}
    </div>
  )
}

function MessageAvatar({ label }: { label: string }) {
  return (
    <Avatar size="sm" className="mt-1 shrink-0 bg-primary-alpha-16">
      <AvatarText className="text-primary-700 text-xs font-semibold">
        {label}
      </AvatarText>
    </Avatar>
  )
}

function Body({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return <div className={cn("max-w-[min(42rem,85%)] space-y-2", className)}>{children}</div>
}

function Bubble({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        "rounded-2xl bg-primary-600 px-4 py-3 text-sm text-white shadow-sm",
        className
      )}
    >
      {children}
    </div>
  )
}

function Content({
  children,
  markdown = false,
  className,
}: {
  children: ReactNode
  markdown?: boolean
  className?: string
}) {
  if (markdown && typeof children === "string") {
    return (
      <div
        className={cn(
          "prose prose-sm max-w-none text-strongest prose-p:my-2 prose-pre:rounded-xl prose-pre:bg-neutral-950 prose-pre:text-neutral-50",
          className
        )}
      >
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
      </div>
    )
  }

  return (
    <div className={cn("whitespace-pre-wrap text-sm leading-6", className)}>
      {children}
    </div>
  )
}

function Meta({ children }: { children: ReactNode }) {
  return <p className="text-xs text-disabled">{children}</p>
}

export const ChatMessage = Object.assign(Root, {
  Avatar: MessageAvatar,
  Body,
  Bubble,
  Content,
  Meta,
  Assistant: function Assistant(props: Omit<ChatMessageProps, "from">) {
    return <Root from="assistant" {...props} />
  },
  User: function User(props: Omit<ChatMessageProps, "from">) {
    return <Root from="user" {...props} />
  },
})
