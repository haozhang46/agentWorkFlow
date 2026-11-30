import { readFileSync, existsSync } from "node:fs"
import path from "node:path"

import type { PublicWorkflow, WorkflowConfig } from "@/lib/dify/types"

const SAMPLE_WORKFLOWS: WorkflowConfig[] = [
  {
    id: "sample-support",
    name: "Sample Support Chatflow",
    description:
      "Local mock when Dify is offline. Replace with a real API key in config/workflows.json.",
    mode: "chatflow",
    apiKey: "",
  },
  {
    id: "sample-agent",
    name: "Sample Research Agent",
    description:
      "Mock agent that streams a short research reply for UI demos.",
    mode: "agent",
    apiKey: "",
  },
]

function parseWorkflows(raw: string): WorkflowConfig[] {
  const parsed = JSON.parse(raw) as WorkflowConfig[]
  if (!Array.isArray(parsed)) {
    throw new Error("workflows config must be a JSON array")
  }
  return parsed.map((item, index) => {
    if (!item?.id || !item?.name) {
      throw new Error(`workflows[${index}] needs id and name`)
    }
    return {
      id: String(item.id),
      name: String(item.name),
      description: String(item.description ?? ""),
      mode: (item.mode ?? "chatflow") as WorkflowConfig["mode"],
      apiKey: String(item.apiKey ?? ""),
    }
  })
}

export function getDifyBaseUrl() {
  return (
    process.env.DIFY_API_BASE_URL?.replace(/\/$/, "") ||
    "http://127.0.0.1/v1"
  )
}

export function getDifyConsoleUrl() {
  return (
    process.env.DIFY_CONSOLE_URL?.replace(/\/$/, "") || "http://127.0.0.1"
  )
}

export function loadWorkflows(): WorkflowConfig[] {
  const fromEnv = process.env.DIFY_WORKFLOWS_JSON
  if (fromEnv?.trim()) {
    try {
      return parseWorkflows(fromEnv)
    } catch (error) {
      console.error("Invalid DIFY_WORKFLOWS_JSON", error)
    }
  }

  const filePath =
    process.env.DIFY_WORKFLOWS_FILE ||
    path.join(process.cwd(), "config", "workflows.json")

  if (existsSync(/* turbopackIgnore: true */ filePath)) {
    try {
      return parseWorkflows(
        readFileSync(/* turbopackIgnore: true */ filePath, "utf8")
      )
    } catch (error) {
      console.error(`Failed to read ${filePath}`, error)
    }
  }

  return SAMPLE_WORKFLOWS
}

export function getWorkflow(id: string) {
  return loadWorkflows().find((workflow) => workflow.id === id)
}

export function toPublicWorkflow(workflow: WorkflowConfig): PublicWorkflow {
  return {
    id: workflow.id,
    name: workflow.name,
    description: workflow.description,
    mode: workflow.mode,
    available: Boolean(workflow.apiKey),
  }
}

export function isMockMode(workflow?: WorkflowConfig | null) {
  if (!workflow) return true
  if (!workflow.apiKey) return true
  return process.env.DIFY_FORCE_MOCK === "1"
}
