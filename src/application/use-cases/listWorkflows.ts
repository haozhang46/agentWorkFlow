import type { WorkflowCatalog } from "../ports/WorkflowCatalog";

export async function listWorkflows(catalog: WorkflowCatalog) {
  return catalog.list();
}
