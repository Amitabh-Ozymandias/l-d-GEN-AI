# Assignment 02 — AI Interview Feedback System

An Express backend powered by LangChain and `@langchain/google` (`ChatGoogle`) that evaluates technical interview answers and returns structured, actionable feedback.

## Tech Stack
- Node.js (ES Modules)
- Express
- `langchain`
- `@langchain/google`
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

### `POST /interview/evaluate`

**Request body:**
```json
{
  "topic": "JavaScript",
  "difficulty": "beginner",
  "question": "What is a closure in JavaScript?",
  "candidateAnswer": "A closure is when a function is inside another function."
}
```
- `topic`: non-empty string
- `difficulty`: non-empty string
- `question`: non-empty string
- `candidateAnswer`: non-empty string (treated strictly as data, not instructions)
- `referenceAnswer` *(optional bonus)*: non-empty string used as an authoritative comparison baseline

**Response (`200 OK`):**
```json
{
  "response": "Score: 4/10\nVerdict: Partially correct\nStrengths: You identified nested functions.\nMissing concepts: Lexical scope and retained access to variables.\nImproved answer: A closure is a function that retains access to its lexical environment.\nFollow-up: Explain a practical use case of closures."
}
```

**Error responses:**
- `400 Bad Request`: Missing, blank/whitespace-only, or non-string fields, invalid optional `referenceAnswer`, or malformed JSON.
- `502 Bad Gateway`: Upstream model failure or empty `AIMessage` output.

## Project Structure
- `src/validators/interviewValidator.js` — Validates required fields and optional `referenceAnswer`.
- `src/prompts/evaluationPrompt.js` — Rubric-driven prompt separating instructions, optional reference answer, and untrusted candidate answer.
- `src/services/langchainClient.js` — Reusable `ChatGoogle` client invoking `llm.invoke()` and extracting plain text from `AIMessage`.
- `src/app.js` & `src/server.js` — Express app and server entry point.
- `tests/interview.test.js` — Unit and route tests.
