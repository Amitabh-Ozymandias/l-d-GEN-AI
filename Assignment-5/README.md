# Assignment 05 — AI Smart Expense Assistant

An Express backend using LangChain's `createAgent()`, `@langchain/google` (`ChatGoogle`), and deterministic JavaScript business tools wrapped with Zod schemas to analyze monthly spending in INR and track a `20,000` INR budget.

## Tech Stack
- Node.js (ES Modules)
- Express
- `langchain` (`createAgent`, `tool`)
- `@langchain/google`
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

### `POST /expenses/chat`

**Request body:**
```json
{
  "prompt": "Where am I spending the most money and how much budget is left?"
}
```
- `prompt`: non-empty string
- `allowExpenseWrite` *(optional bonus, boolean, defaults to `false`)*: explicit user authorization required in application logic before `add_expense` can modify the in-memory store

**Response (`200 OK`):**
```json
{
  "response": "Shopping is your highest spending category at INR 5,500. You have spent INR 13,500 of your INR 20,000 budget, leaving INR 6,500. Consider reducing discretionary shopping."
}
```

**Error responses:**
- `400 Bad Request`: Missing, blank, or non-string `prompt`, non-boolean `allowExpenseWrite`, or malformed JSON.
- `502 Bad Gateway`: Upstream agent failure or empty output.

## Tools Implemented
- `get_total_expenses` (`{}`) — Total expenditure (`INR 13,500` on starter data)
- `get_category_expenses` (`{ category }`) — Category total or not-found result
- `get_expense_breakdown` (`{}`) — Grouped category totals sorted descending and highest category (`Shopping`)
- `get_budget_status` (`{ proposedAmount? }`) — Monthly budget (`20,000`), total, remaining (`6,500`), and deterministic projection for proposed purchases
- `add_expense` *(bonus)* (`{ category, amount }`) — Validates positive finite amounts and enforces `allowExpenseWrite === true` via `AsyncLocalStorage` before updating in-memory data (resets on restart)

## Project Structure
- `src/data/expenseStore.js` — Frozen starter data and deterministic JavaScript calculations.
- `src/context/requestAuthContext.js` — Per-request `AsyncLocalStorage` write-authorization context.
- `src/tools/expenseTools.js` — Zod-validated LangChain tools with execution logging.
- `src/prompts/expensePrompt.js` — System instructions separating verified figures from grounded advice.
- `src/validators/expenseValidator.js` — Request validation.
- `src/services/expenseAgent.js` — Reusable `ChatGoogle` + `createAgent` setup.
- `src/app.js` & `src/server.js` — Express app and server entry point.
- `tests/expense.test.js` — Calculation, tool, authorization, and route tests.
