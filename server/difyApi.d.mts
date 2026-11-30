import type { IncomingMessage, ServerResponse } from "node:http";

export type DifyApiMiddleware = (
  req: IncomingMessage,
  res: ServerResponse,
  next: (err?: unknown) => void,
) => void;

export function createDifyApiMiddleware(): DifyApiMiddleware;
