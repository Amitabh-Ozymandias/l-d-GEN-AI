# Assignment 06 — AI Shopping Advisor and Market Comparison Agent

An Express backend combining internal store catalogue tools (with Zod schemas) and external web research (`TavilySearch`) through LangChain's `createAgent()` and `@langchain/google` (`ChatGoogle`).

## Tech Stack
- Node.js (ES Modules)
- Express
- `langchain` (`createAgent`, `tool`)
- `@langchain/google`
- `@langchain/tavily`
- `zod`
- `dotenv`

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure environment variables in `.env` (see `.env.example`):
   ```env
   GEMINI_API_KEY=your_gemini_api_key_here
   GEMINI_MODEL=gemini-2.5-flash
   TAVILY_API_KEY=your_tavily_api_key_here
   PORT=3000
   ```
3. Start the server:
   ```bash
   npm start
   ```
4. Run automated tests:
   ```bash
   npm test
   ```

## API Contract

### `POST /shopping/chat`

**Request body:**
```json
{
  "prompt": "I am a software engineering student looking for a laptop within 60000 with at least 16GB RAM. What should I buy from your store?"
}
```
- `prompt`: non-empty string

**Response (`200 OK`):**
```json
{
  "response": "The ASUS Vivobook costs INR 55,000, has 16GB RAM and is in stock. The Dell Inspiron also meets the budget and RAM requirements but is out of stock."
}
```

**Error responses:**
- `400 Bad Request`: Missing, blank, or non-string `prompt`, or malformed JSON.
- `502 Bad Gateway`: Upstream agent/search failure or empty output.

## Tools Implemented
- `search_product` (`{ productName }`) — Internal catalogue lookup by name
- `filter_products` (`{ category, maxPrice?, minRamGB? }`) — Deterministic category, inclusive `maxPrice`, and `minRamGB` filtering with stock metadata
- `check_stock` (`{ productName }`) — Store availability check
- `calculate_bundle_cost` *(bonus)* (`{ items, budget? }`) — Deterministic combined cost, stock sufficiency, and budget check for multiple selected products
- `TavilySearch` — External market research and online price comparison (used only when external comparison is requested)

## Project Structure
- `src/data/catalogue.js` — Frozen `products` catalogue and deterministic filter/lookup/bundle functions.
- `src/tools/shoppingTools.js` — Zod-validated internal tools with execution logging.
- `src/prompts/shoppingPrompt.js` — Grounding rules for store vs. external prices, out-of-stock disclosure, source URLs, and configuration uncertainty.
- `src/validators/shoppingValidator.js` — Request validation.
- `src/services/shoppingAgent.js` — Reusable `ChatGoogle` + `TavilySearch` + `createAgent` setup.
- `src/app.js` & `src/server.js` — Express app and server entry point.
- `tests/shopping.test.js` — Catalogue, tool, validation, and route tests.
