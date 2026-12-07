import "dotenv/config";
import { createApp } from "./app.js";
import { createShoppingAdvisor } from "./services/shoppingAgent.js";

// Initialize ChatGoogle, TavilySearch, and createAgent once outside the request handler.
const askShoppingAdvisor = createShoppingAdvisor();
const app = createApp({ askShoppingAdvisor });

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`Shopping advisor agent listening on http://localhost:${port}`);
});
