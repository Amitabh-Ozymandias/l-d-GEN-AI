import "dotenv/config";
import { createApp } from "./app.js";
import { createCareerResearchAgent } from "./services/careerAgent.js";

// Initialize ChatGoogle, TavilySearch, and createAgent once outside the request handler.
const analyzeCareer = createCareerResearchAgent();
const app = createApp({ analyzeCareer });

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`Career research assistant listening on http://localhost:${port}`);
});
