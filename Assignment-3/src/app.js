import express from "express";
import { buildCareerUserPrompt } from "./prompts/careerPrompt.js";
import { validateCareerRequest } from "./validators/careerValidator.js";

/**
 * Builds and configures the Express application for career research analysis.
 *
 * @param {{ analyzeCareer: (userPrompt: string) => Promise<string> }} deps
 * @returns {import("express").Express}
 */
export function createApp({ analyzeCareer }) {
  if (typeof analyzeCareer !== "function") {
    throw new TypeError("createApp requires an analyzeCareer function.");
  }

  const app = express();
  app.use(express.json());

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON payload." });
    }
    return next(err);
  });

  app.post("/career/analyze", async (req, res) => {
    const validation = validateCareerRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const userPrompt = buildCareerUserPrompt(validation.data);

    try {
      const analysisText = await analyzeCareer(userPrompt);
      if (typeof analysisText !== "string" || analysisText.trim().length === 0) {
        return res.status(502).json({
          error: "Unable to complete career analysis at this time."
        });
      }

      return res.status(200).json({ response: analysisText.trim() });
    } catch (error) {
      console.error(
        "Failed to analyze career profile:",
        error?.message ?? error
      );
      return res.status(502).json({
        error: "Unable to complete career analysis at this time."
      });
    }
  });

  return app;
}
