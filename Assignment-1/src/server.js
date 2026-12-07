import "dotenv/config";
import { createApp } from "./app.js";
import { createGeminiReplyGenerator } from "./services/geminiClient.js";

// Initialize one reusable Gemini client outside the request handler and verify key presence.
const generateReply = createGeminiReplyGenerator();
const app = createApp({ generateReply });

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`Support reply server listening on http://localhost:${port}`);
});
