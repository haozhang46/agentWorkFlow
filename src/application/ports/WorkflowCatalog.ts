import type { WorkflowSummary } from "../../domain/chat";

export type WorkflowCatalogResult = {
  workflows: WorkflowSummary[];
  consoleUrl: string;
};

export type WorkflowCatalog = {
  list(): Promise<WorkflowCatalogResult>;
};
