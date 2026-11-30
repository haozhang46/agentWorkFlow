import { z } from "zod";

/** Edge schema for the chat composer. */
export const chatFormSchema = z.object({
  draft: z.string(),
});
