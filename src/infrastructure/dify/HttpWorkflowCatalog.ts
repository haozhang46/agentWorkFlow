import type { WorkflowCatalog } from "../../application/ports/WorkflowCatalog";

export function createHttpWorkflowCatalog(baseUrl = ""): WorkflowCatalog {
  return {
    async list() {
      const response = await fetch(`${baseUrl}/api/workflows`);
      if (!response.ok) {
        throw new Error(`Failed to load workflows (${response.status})`);
      }
      return (await response.json()) as Awaited<ReturnType<WorkflowCatalog["list"]>>;
    },
  };
}
