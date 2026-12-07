# Assignment 04 — AI University Helpdesk Agent

An Express backend powered by LangChain's `createAgent()`, `@langchain/google` (`ChatGoogle`), and a Zod-validated custom tool (`get_university_information`) that retrieves internal university policies without guessing.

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

### `POST /helpdesk/chat`

**Request body:**
```json
{
  "prompt": "What happens if my attendance is 70%?"
}
```
- `prompt`: non-empty string

**Response (`200 OK`):**
```json
{
  "response": "The university requires at least 75% attendance. Your attendance of 70% is below the threshold. Contact academic administration for guidance."
}
```

**Error responses:**
- `400 Bad Request`: Missing, blank, or non-string `prompt`, or malformed JSON.
- `502 Bad Gateway`: Upstream agent failure or empty output.

## Custom Tool
- `get_university_information`: Looks up normalized topics (`attendance`, `examination`, `fees`, `library`, `assignments`, `scholarship`, plus common aliases like `exams` and `fee`), logs tool executions, and returns `"Information unavailable..."` for unknown topics.

## Project Structure
- `src/data/universityInfo.js` — Starter dataset and `lookupUniversityInformation` helper.
- `src/tools/universityTool.js` — Zod-validated `get_university_information` LangChain tool.
- `src/prompts/helpdeskPrompt.js` — System instructions enforcing tool usage and preventing fabricated policies/guarantees.
- `src/validators/helpdeskValidator.js` — Request validation.
- `src/services/helpdeskAgent.js` — Reusable `ChatGoogle` + `createAgent` setup and final-message extractor.
- `src/app.js` & `src/server.js` — Express app and server entry point.
- `tests/helpdesk.test.js` — Lookup, tool, validation, and route tests.
