import { NextResponse } from "next/server"

import {
  getDifyConsoleUrl,
  loadWorkflows,
  toPublicWorkflow,
} from "@/lib/dify/config"

export async function GET() {
  const workflows = loadWorkflows().map(toPublicWorkflow)
  return NextResponse.json({
    workflows,
    consoleUrl: getDifyConsoleUrl(),
    mockFallback: workflows.every((workflow) => !workflow.available),
  })
}
