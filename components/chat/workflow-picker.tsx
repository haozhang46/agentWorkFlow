"use client"

import { ExternalLink, Workflow } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import type { PublicWorkflow } from "@/lib/dify/types"
import { cn } from "@/lib/utils"

type WorkflowPickerProps = {
  workflows: PublicWorkflow[]
  value?: string
  consoleUrl: string
  loading?: boolean
  onChange: (workflowId: string) => void
  className?: string
}

export function WorkflowPicker({
  workflows,
  value,
  consoleUrl,
  loading,
  onChange,
  className,
}: WorkflowPickerProps) {
  const selected = workflows.find((workflow) => workflow.id === value)

  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-2xl border border-neutral-alpha-16 bg-white/80 p-4 shadow-sm backdrop-blur",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-strongest">
            <Workflow className="size-4 text-primary-600" />
            Workflow
          </div>
          <p className="text-xs leading-5 text-disabled">
            Pick a published Dify Chatflow or Agent. Edit graphs in the Dify
            console.
          </p>
        </div>
        <Button asChild size="sm" variant="neutral-light" appearance="outline">
          <a href={consoleUrl} target="_blank" rel="noreferrer">
            Open Dify
            <ExternalLink className="size-3.5" />
          </a>
        </Button>
      </div>

      <Select
        value={value ?? null}
        onChange={(key) => {
          if (key != null) onChange(String(key))
        }}
        isDisabled={loading || workflows.length === 0}
        loading={loading}
        className="w-full"
      >
        <Select.Trigger>
          <Select.Value
            placeholder={loading ? "Loading workflows…" : "Select a workflow"}
          />
        </Select.Trigger>
        <Select.Popover className="w-[var(--trigger-width)] min-w-64">
          {workflows.map((workflow) => (
            <Select.Item
              key={workflow.id}
              value={workflow.id}
              textValue={workflow.name}
            >
              {workflow.name}
              {!workflow.available ? " (sample)" : ""}
            </Select.Item>
          ))}
        </Select.Popover>
      </Select>

      {selected ? (
        <div className="space-y-2 rounded-xl bg-neutral-alpha-8 px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="info" appearance="soft">
              {selected.mode}
            </Badge>
            <Badge
              variant={selected.available ? "success" : "neutral"}
              appearance="soft"
            >
              {selected.available ? "live API key" : "mock fallback"}
            </Badge>
          </div>
          <p className="text-sm leading-6 text-body">{selected.description}</p>
        </div>
      ) : null}
    </div>
  )
}
