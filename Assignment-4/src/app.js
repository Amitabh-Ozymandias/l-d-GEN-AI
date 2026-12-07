import express from "express";
import { validateHelpdeskRequest } from "./validators/helpdeskValidator.js";

/**
 * Builds and configures the Express application for the university helpdesk.
 *
 * @param {{ askHelpdesk: (prompt: string) => Promise<string> }} deps
 * @returns {import("express").Express}
 */
export function createApp({ askHelpdesk }) {
  if (typeof askHelpdesk !== "function") {
    throw new TypeError("createApp requires an askHelpdesk function.");
  }

  const app = express();
  app.use(express.json());

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON payload." });
    }
    return next(err);
  });

  app.post("/helpdesk/chat", async (req, res) => {
    const validation = validateHelpdeskRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const replyText = await askHelpdesk(validation.data.prompt);
      if (typeof replyText !== "string" || replyText.trim().length === 0) {
        return res.status(502).json({
          error: "Unable to process your helpdesk request at this time."
        });
      }

      return res.status(200).json({ response: replyText.trim() });
    } catch (error) {
      console.error(
        "Failed to process helpdesk request:",
        error?.message ?? error
      );
      return res.status(502).json({
        error: "Unable to process your helpdesk request at this time."
      });
    }
  });

  return app;
}
