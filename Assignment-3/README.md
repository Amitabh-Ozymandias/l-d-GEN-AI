# Assignment 03 — AI Career Research Assistant

An Express backend using LangChain's `createAgent()`, `@langchain/google` (`ChatGoogle`), and `@langchain/tavily` (`TavilySearch`) to research current job requirements and generate a personalized learning roadmap.

## Tech Stack
- Node.js (ES Modules)
- Express
- `langchain` (`createAgent`)
- `@langchain/google`
- `@langchain/tavily`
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

### `POST /career/analyze`

**Request body:**
```json
{
  "targetRole": "Backend Developer",
  "currentSkills": ["JavaScript", "Node.js", "Express", "MongoDB"],
  "experienceLevel": "Fresher",
  "location": "India"
}
```
- `targetRole`: non-empty string
- `currentSkills`: array of non-empty strings (empty array `[]` is allowed for beginners)
- `experienceLevel`: non-empty string
- `location`: non-empty string
- `weeksAvailable` *(optional bonus)*: integer from `1` to `52` (defaults to `4`)

**Response (`200 OK`):**
Returns `{ "response": "..." }` containing:
1. Current market requirements grounded in Tavily search
2. Existing strengths
3. Skill gaps and priorities
4. Week-by-week learning roadmap (4 weeks by default, or `weeksAvailable`)
5. Project recommendations
6. Relevant source URLs actually retrieved via search (or explicit disclosure if evidence is insufficient)

**Error responses:**
- `400 Bad Request`: Invalid fields, non-array `currentSkills`, invalid `weeksAvailable`, or malformed JSON.
- `502 Bad Gateway`: Upstream agent/search failure or empty output.

## Project Structure
- `src/validators/careerValidator.js` — Profile and `weeksAvailable` validation.
- `src/prompts/careerPrompt.js` — Research grounding rules, untrusted web content isolation, and profile prompt builder.
- `src/services/careerAgent.js` — Reusable `ChatGoogle` + `TavilySearch` + `createAgent` setup and final-message extractor.
- `src/app.js` & `src/server.js` — Express app and server entry point.
- `tests/career.test.js` — Unit and route tests.
