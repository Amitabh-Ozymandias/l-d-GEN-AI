import { createAgent } from "langchain";
import { ChatGoogle } from "@langchain/google";
import { HELPDESK_SYSTEM_PROMPT } from "../prompts/helpdeskPrompt.js";
import { getUniversityInformationTool } from "../tools/universityTool.js";

const DEFAULT_MODEL = "gemini-2.5-flash";

/**
 * Extracts plain text from a LangChain message content field.
 *
 * @param {unknown} content
 * @returns {string}
 */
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
 * Extracts only the final assistant text from an agent.invoke() result,
 * ignoring intermediate tool call and tool output messages.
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
 * Initializes ChatGoogle and a LangChain createAgent() with the custom
 * university lookup tool once outside the request handler.
 *
 * @param {{ apiKey?: string, model?: string }} [options]
 * @returns {(prompt: string) => Promise<string>}
 */
export function createHelpdeskAgent(options = {}) {
  const apiKey = options.apiKey ?? process.env.GEMINI_API_KEY;
  if (typeof apiKey !== "string" || apiKey.trim().length === 0) {
    throw new Error(
      "Missing GEMINI_API_KEY environment variable. Set it in .env before starting the server."
    );
  }

  const configuredModel = options.model ?? process.env.GEMINI_MODEL;
  const modelName =
    typeof configuredModel === "string" && configuredModel.trim().length > 0
      ? configuredModel.trim()
      : DEFAULT_MODEL;

  const model = new ChatGoogle({
    apiKey: apiKey.trim(),
    model: modelName,
    temperature: 0.1
  });

  const agent = createAgent({
    model,
    tools: [getUniversityInformationTool],
    systemPrompt: HELPDESK_SYSTEM_PROMPT
  });

  return async function askHelpdesk(prompt) {
    const result = await agent.invoke({
      messages: [{ role: "user", content: prompt }]
    });

    const text = extractFinalAgentText(result);
    if (!text) {
      throw new Error("Helpdesk agent returned an empty response.");
    }
    return text;
  };
}
