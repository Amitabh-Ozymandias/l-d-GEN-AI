import { createAgent } from "langchain";
import { ChatGoogle } from "@langchain/google";
import { TavilySearch } from "@langchain/tavily";
import { SHOPPING_SYSTEM_PROMPT } from "../prompts/shoppingPrompt.js";
import { internalShoppingTools } from "../tools/shoppingTools.js";

const DEFAULT_MODEL = "gemini-2.5-flash";

function extractContentText(content) {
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
 * Extracts only the final assistant text from an agent.invoke() result.
 *
 * @param {{ messages?: Array<{ content?: unknown, role?: string, _getType?: () => string }> } | null | undefined} result
 * @returns {string}
 */
export function extractFinalAgentText(result) {
  const messages = result?.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    return "";
  }

  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (!msg || typeof msg !== "object") continue;

    const type =
      typeof msg._getType === "function" ? msg._getType() : msg.role;
    if (type !== "ai" && type !== "assistant") {
      continue;
    }

    const text = extractContentText(msg.content);
    if (text) {
      return text;
    }
  }

  return "";
}

/**
 * Initializes ChatGoogle, TavilySearch, and createAgent with all internal
 * and external tools once outside the request handler.
 *
 * @param {{ geminiApiKey?: string, tavilyApiKey?: string, model?: string }} [options]
 * @returns {(prompt: string) => Promise<string>}
 */
export function createShoppingAdvisor(options = {}) {
  const geminiApiKey = options.geminiApiKey ?? process.env.GEMINI_API_KEY;
  if (typeof geminiApiKey !== "string" || geminiApiKey.trim().length === 0) {
    throw new Error(
      "Missing GEMINI_API_KEY environment variable. Set it in .env before starting the server."
    );
  }

  const tavilyApiKey = options.tavilyApiKey ?? process.env.TAVILY_API_KEY;
  if (typeof tavilyApiKey !== "string" || tavilyApiKey.trim().length === 0) {
    throw new Error(
      "Missing TAVILY_API_KEY environment variable. Set it in .env before starting the server."
    );
  }

  const configuredModel = options.model ?? process.env.GEMINI_MODEL;
  const modelName =
    typeof configuredModel === "string" && configuredModel.trim().length > 0
      ? configuredModel.trim()
      : DEFAULT_MODEL;

  const model = new ChatGoogle({
    apiKey: geminiApiKey.trim(),
    model: modelName,
    temperature: 0.1
  });

  const tavilyTool = new TavilySearch({
    tavilyApiKey: tavilyApiKey.trim(),
    maxResults: 5,
    topic: "general",
    searchDepth: "basic"
  });

  const agent = createAgent({
    model,
    tools: [...internalShoppingTools, tavilyTool],
    systemPrompt: SHOPPING_SYSTEM_PROMPT
  });

  return async function askShoppingAdvisor(prompt) {
    const result = await agent.invoke({
      messages: [{ role: "user", content: prompt }]
    });

    const text = extractFinalAgentText(result);
    if (!text) {
      throw new Error("Shopping advisor returned an empty response.");
    }
    return text;
  };
}
