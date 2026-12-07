import express from "express";
import { validateExpenseRequest } from "./validators/expenseValidator.js";

/**
 * Builds and configures the Express application for the expense assistant.
 *
 * @param {{ askExpenseAssistant: (input: { prompt: string, allowExpenseWrite: boolean }) => Promise<string> }} deps
 * @returns {import("express").Express}
 */
export function createApp({ askExpenseAssistant }) {
  if (typeof askExpenseAssistant !== "function") {
    throw new TypeError("createApp requires an askExpenseAssistant function.");
  }

  const app = express();
  app.use(express.json());

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON payload." });
    }
    return next(err);
  });

  app.post("/expenses/chat", async (req, res) => {
    const validation = validateExpenseRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const replyText = await askExpenseAssistant(validation.data);
      if (typeof replyText !== "string" || replyText.trim().length === 0) {
        return res.status(502).json({
          error: "Unable to process your expense request at this time."
        });
      }

      return res.status(200).json({ response: replyText.trim() });
    } catch (error) {
      console.error(
        "Failed to process expense request:",
        error?.message ?? error
      );
      return res.status(502).json({
        error: "Unable to process your expense request at this time."
      });
    }
  });

  return app;
}
