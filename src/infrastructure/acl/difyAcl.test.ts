import { describe, expect, it } from "vitest";
import { difySseToChatEvent } from "./difyAcl";

describe("difyAcl", () => {
  it("maps conversation_id to conversationId", () => {
    expect(
      difySseToChatEvent({
        event: "message",
        answer: "hi",
        conversation_id: "c-1",
      }),
    ).toEqual({
      event: "message",
      answer: "hi",
      conversationId: "c-1",
      message: undefined,
      data: undefined,
    });
  });

  it("defaults missing event", () => {
    expect(difySseToChatEvent({ conversation_id: "c-2" }).event).toBe("message");
  });
});
