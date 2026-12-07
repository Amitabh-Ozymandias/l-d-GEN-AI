import "dotenv/config";
import { createApp } from "./app.js";
import { createHelpdeskAgent } from "./services/helpdeskAgent.js";

// Initialize ChatGoogle and createAgent once outside the request handler.
const askHelpdesk = createHelpdeskAgent();
const app = createApp({ askHelpdesk });

const port = Number(process.env.PORT) || 3000;
app.listen(port, () => {
  console.log(`University helpdesk agent listening on http://localhost:${port}`);
});
