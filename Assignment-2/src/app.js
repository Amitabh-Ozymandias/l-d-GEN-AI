import express from "express";
import { buildEvaluationMessages } from "./prompts/evaluationPrompt.js";
import { validateInterviewRequest } from "./validators/interviewValidator.js";

/**
 * Builds and configures the Express application for interview evaluation.
 *
 * @param {{ evaluateAnswer: (messages: Array<[string, string]>) => Promise<string> }} deps
 * @returns {import("express").Express}
 */
export function createApp({ evaluateAnswer }) {
  if (typeof evaluateAnswer !== "function") {
    throw new TypeError("createApp requires an evaluateAnswer function.");
  }

  const app = express();
  app.use(express.json());

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON payload." });
    }
    return next(err);
  });

  app.post("/interview/evaluate", async (req, res) => {
    const validation = validateInterviewRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const messages = buildEvaluationMessages(validation.data);

    try {
      const evaluationText = await evaluateAnswer(messages);
      if (typeof evaluationText !== "string" || evaluationText.trim().length === 0) {
        return res.status(502).json({
          error: "Unable to evaluate the interview answer at this time."
        });
      }

      return res.status(200).json({ response: evaluationText.trim() });
    } catch (error) {
      console.error(
        "Failed to evaluate interview answer:",
        error?.message ?? error
      );
      return res.status(502).json({
        error: "Unable to evaluate the interview answer at this time."
      });
    }
  });

  return app;
}
