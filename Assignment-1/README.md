# Assignment 01 — Policy-Grounded Customer Support Reply Backend

An Express backend that drafts empathetic, policy-grounded e-commerce customer support replies using the native `@google/genai` SDK.

## Tech Stack
- Node.js (ES Modules)
- Express
- `@google/genai`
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

### `POST /support/reply`

**Request body:**
```json
{
  "customerName": "Rahul",
  "complaint": "I received a damaged product yesterday.",
  "tone": "professional"
}
```
- `customerName`: non-empty string
- `complaint`: non-empty string
- `tone`: one of `"professional"`, `"friendly"`, `"apologetic"`

**Response (`200 OK`):**
```json
{
  "response": "Dear Rahul, we apologize for the inconvenience. Damaged products are eligible for replacement after verification. Please share your order details and photographs of the damaged product so we can assist you."
}
```

**Error responses:**
- `400 Bad Request`: Missing, blank, or non-string fields, unsupported `tone`, or malformed JSON (rejected before calling Gemini).
- `502 Bad Gateway`: Upstream model/network failure or empty model output.

## Company Policies Enforced
- Returns are accepted within seven days of delivery.
- Refunds take five to seven business days after approval.
- Damaged products are eligible for replacement after verification.
- Orders may be cancelled only before shipment.

## Project Structure
- `src/config/policies.js` — Company policy list separated from user input.
- `src/validators/supportValidator.js` — Request payload and tone validation.
- `src/prompts/supportPrompt.js` — Prompt builder isolating role, policies, tone, and untrusted customer data.
- `src/services/geminiClient.js` — Single reusable `GoogleGenAI` client initialized outside request handlers.
- `src/app.js` & `src/server.js` — Express app and server entry point.
- `tests/support.test.js` — Unit and route tests.
