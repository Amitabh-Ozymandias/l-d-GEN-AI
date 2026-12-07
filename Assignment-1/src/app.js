import express from "express";
import { buildSupportPrompt } from "./prompts/supportPrompt.js";
import { validateSupportRequest } from "./validators/supportValidator.js";

/**
 * Builds and configures the Express application.
 *
 * @param {{ generateReply: (promptParts: { systemInstruction: string, contents: string }) => Promise<string> }} deps
 * @returns {import("express").Express}
 */
export function createApp({ generateReply }) {
  if (typeof generateReply !== "function") {
    throw new TypeError("createApp requires a generateReply function.");
  }

  const app = express();
  app.use(express.json());

  // Handle malformed JSON request bodies with HTTP 400
  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON payload." });
    }
    return next(err);
  });

  app.post("/support/reply", async (req, res) => {
    const validation = validateSupportRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const promptParts = buildSupportPrompt(validation.data);

    try {
      const replyText = await generateReply(promptParts);
      if (typeof replyText !== "string" || replyText.trim().length === 0) {
        return res.status(502).json({
          error: "Unable to generate a support reply at this time."
        });
      }

      return res.status(200).json({ response: replyText.trim() });
    } catch (error) {
      console.error("Failed to generate support reply:", error?.message ?? error);
      return res.status(502).json({
        error: "Unable to generate a support reply at this time."
      });
    }
  });

  return app;
}
