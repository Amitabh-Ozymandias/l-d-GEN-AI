import { ChatGoogle } from "@langchain/google";

const DEFAULT_MODEL = "gemini-2.5-flash";

/**
 * Extracts plain text from a LangChain AIMessage response.
 *
 * @param {unknown} aiMessage
 * @returns {string}
 */
export function extractMessageText(aiMessage) {
  if (!aiMessage || typeof aiMessage !== "object") {
    return "";
  }

  const { content } = aiMessage;
  if (typeof content === "string") {
    return content.trim();
  }

  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && typeof part.text === "string") {
          return part.text;
        }
        return "";
      })
      .join("")
      .trim();
  }

  return "";
}

/**
 * Creates a single reusable LangChain ChatGoogle client outside request handlers
 * and returns an evaluator function using llm.invoke().
 *
 * @param {{ apiKey?: string, model?: string }} [options]
 * @returns {(messages: Array<[string, string]>) => Promise<string>}
 */
export function createLangChainEvaluator(options = {}) {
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

  const llm = new ChatGoogle({
    apiKey: apiKey.trim(),
    model,
    temperature: 0.2
  });

  return async function evaluateAnswer(messages) {
    const aiMessage = await llm.invoke(messages);
    const text = extractMessageText(aiMessage);
    if (!text) {
      throw new Error("Model returned an empty evaluation.");
    }
    return text;
  };
}
