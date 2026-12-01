import type { WorkflowCatalog } from "../../application/ports/WorkflowCatalog";
import type { RequestQueue } from "../queue/RequestQueue";

export function createHttpWorkflowCatalog(queue: RequestQueue, baseUrl = ""): WorkflowCatalog {
  return {
    list() {
      return queue.enqueue(
        async function listWorkflows(qSignal) {
          const response = await fetch(`${baseUrl}/api/workflows`, {
            signal: qSignal,
          });
          if (!response.ok) {
            throw new Error(`Failed to load workflows (${response.status})`);
          }
          return (await response.json()) as Awaited<ReturnType<WorkflowCatalog["list"]>>;
        },
        { key: "workflows:list" },
      );
    },
  };
}
