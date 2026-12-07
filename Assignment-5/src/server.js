import "dotenv/config";
import { createApp } from "./app.js";
import { createExpenseAssistant } from "./services/expenseAgent.js";

// Initialize ChatGoogle, tools, and createAgent once outside the request handler.
const askExpenseAssistant = createExpenseAssistant();
const app = createApp({ askExpenseAssistant });

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`Smart expense assistant listening on http://localhost:${port}`);
});
