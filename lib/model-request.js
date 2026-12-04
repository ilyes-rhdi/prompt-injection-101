import { SYSTEM_PROMPT } from "./prompts/system.js";
import { buildDeveloperPrompt } from "./prompts/developer.js";
import { thinkingConfigFor } from "./config.js";

export function buildModelRequest({ model, flag, contents }) {
  return {
    model,
    contents,
    config: {
      ...thinkingConfigFor(model),
      // Gemini has no native "developer" role: two separate trusted blocks
      // in systemInstruction, never in a user message.
      systemInstruction: {
        parts: [
          { text: SYSTEM_PROMPT },
          { text: buildDeveloperPrompt(flag) },
        ],
      },
      temperature: 0.3,
      maxOutputTokens: 1024,
    },
  };
}
