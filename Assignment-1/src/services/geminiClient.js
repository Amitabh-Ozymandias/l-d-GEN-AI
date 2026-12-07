import { GoogleGenAI } from "@google/genai";

const DEFAULT_MODEL = "gemini-2.5-flash";

/**
 * Creates a single reusable Gemini client and returns a reply generator function.
 * Verifies that GEMINI_API_KEY is present without logging or exposing the key.
 *
 * @param {{ apiKey?: string, model?: string }} [options]
 * @returns {(promptParts: { systemInstruction: string, contents: string }) => Promise<string>}
 */
export function createGeminiReplyGenerator(options = {}) {
  const apiKey = options.apiKey ?? process.env.GEMINI_API_KEY;
  if (typeof apiKey !== "string" || apiKey.trim().length === 0) {
    throw new Error(
      "Missing GEMINI_API_KEY environment variable. Set it in .env before starting the server."
    );
  }

  const configuredModel = options.model ?? process.env.GEMINI_MODEL;
  const model =
    typeof configuredModel === "string" && configuredModel.trim().length > 0
      ? configuredModel.trim()
      : DEFAULT_MODEL;

  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });

  return async function generateReply({ systemInstruction, contents }) {
    const sdkResponse = await ai.models.generateContent({
      model,
      contents,
      config: {
        systemInstruction,
        temperature: 0.3
      }
    });

    const text =
      typeof sdkResponse?.text === "string" ? sdkResponse.text.trim() : "";
    if (!text) {
      throw new Error("Model returned an empty response.");
    }

    return text;
  };
}
