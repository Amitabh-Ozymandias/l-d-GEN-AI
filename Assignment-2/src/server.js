import "dotenv/config";
import { createApp } from "./app.js";
import { createLangChainEvaluator } from "./services/langchainClient.js";

// Initialize one reusable ChatGoogle client outside the request handler.
const evaluateAnswer = createLangChainEvaluator();
const app = createApp({ evaluateAnswer });

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`Interview evaluator listening on http://localhost:${port}`);
});
