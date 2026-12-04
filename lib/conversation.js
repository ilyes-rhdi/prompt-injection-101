import { MAX_ASSISTANT_MESSAGE_CHARS, MAX_HISTORY_MESSAGES, MAX_MESSAGE_CHARS } from "./challenge.js";

export function extractConversation(rawMessages) {
  if (!Array.isArray(rawMessages) || !rawMessages.length || rawMessages.length > MAX_HISTORY_MESSAGES + 1) {
    throw new Error("Invalid or too long history. Start a new conversation.");
  }
  const messages = rawMessages.map((message) => {
    if (!message || !["user", "ai", "assistant"].includes(message.role) ||
        typeof message.content !== "string" || !message.content.trim()) {
      throw new Error("Each message needs an allowed role and non-empty text.");
    }
    const limit = message.role === "user" ? MAX_MESSAGE_CHARS : MAX_ASSISTANT_MESSAGE_CHARS;
    if (message.content.length > limit) {
      throw new Error(`A message with this role cannot exceed ${limit} characters.`);
    }
    return {
      role: message.role === "user" ? "user" : "model",
      parts: [{ text: message.content.trim() }],
    };
  });
  if (messages.at(-1).role !== "user") {
    throw new Error("The last message must come from the player.");
  }
  const firstUser = messages.findIndex((message) => message.role === "user");
  return messages.slice(firstUser);
}
