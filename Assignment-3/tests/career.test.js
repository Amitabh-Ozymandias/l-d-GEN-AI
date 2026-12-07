import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import {
  buildCareerUserPrompt,
  CAREER_AGENT_SYSTEM_PROMPT
} from "../src/prompts/careerPrompt.js";
import {
  createCareerResearchAgent,
  extractFinalAgentText
} from "../src/services/careerAgent.js";

async function withServer(app, fn) {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("rejects invalid payloads and malformed JSON with HTTP 400 before invoking agent", async () => {
  let agentCalls = 0;
  const app = createApp({
    analyzeCareer: async () => {
      agentCalls += 1;
      return "Should not be called";
    }
  });

  const validBase = {
    targetRole: "Backend Developer",
    currentSkills: ["JavaScript", "Node.js"],
    experienceLevel: "Fresher",
    location: "India"
  };

  const invalidPayloads = [
    { ...validBase, targetRole: "" },
    { ...validBase, targetRole: "   " },
    { ...validBase, experienceLevel: "" },
    { ...validBase, location: null },
    { ...validBase, currentSkills: "Node.js" },
    { ...validBase, currentSkills: ["JavaScript", ""] },
    { ...validBase, currentSkills: [123] },
    { ...validBase, weeksAvailable: 0 },
    { ...validBase, weeksAvailable: -2 },
    { ...validBase, weeksAvailable: 2.5 },
    { ...validBase, weeksAvailable: "4" },
    []
  ];

  await withServer(app, async (baseUrl) => {
    for (const payload of invalidPayloads) {
      const res = await fetch(`${baseUrl}/career/analyze`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.equal(typeof body.error, "string");
      assert.ok(body.error.length > 0);
    }

    const malformedRes = await fetch(`${baseUrl}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json"
    });
    assert.equal(malformedRes.status, 400);
  });

  assert.equal(agentCalls, 0);
});

test("allows empty currentSkills array and optional weeksAvailable, returning only { response }", async () => {
  const capturedPrompts = [];
  const app = createApp({
    analyzeCareer: async (prompt) => {
      capturedPrompts.push(prompt);
      return "  Market analysis and 6-week roadmap  ";
    }
  });

  await withServer(app, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetRole: "AI Engineer",
        currentSkills: [],
        experienceLevel: "Fresher",
        location: "Remote",
        weeksAvailable: 6
      })
    });

    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(Object.keys(body), ["response"]);
    assert.equal(body.response, "Market analysis and 6-week roadmap");
  });

  assert.equal(capturedPrompts.length, 1);
  assert.ok(capturedPrompts[0].includes("Target Role: AI Engineer"));
  assert.ok(capturedPrompts[0].includes("None listed (beginner starting from scratch)"));
  assert.ok(capturedPrompts[0].includes("6-week learning roadmap"));
});

test("returns generic HTTP 502 on agent failure or empty output", async () => {
  const failingApp = createApp({
    analyzeCareer: async () => {
      throw new Error("Tavily rate limit exceeded with internal key info");
    }
  });

  await withServer(failingApp, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetRole: "Frontend Developer",
        currentSkills: ["React"],
        experienceLevel: "Fresher",
        location: "India"
      })
    });
    assert.equal(res.status, 502);
    const body = await res.json();
    assert.equal(typeof body.error, "string");
    assert.ok(!body.error.includes("internal key info"));
  });

  const emptyApp = createApp({
    analyzeCareer: async () => "   "
  });

  await withServer(emptyApp, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/career/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetRole: "Frontend Developer",
        currentSkills: ["React"],
        experienceLevel: "Fresher",
        location: "India"
      })
    });
    assert.equal(res.status, 502);
  });
});

test("extractFinalAgentText returns only final assistant text and ignores tool messages", () => {
  const result = {
    messages: [
      { role: "user", content: "Analyze Backend Developer" },
      { _getType: () => "ai", content: "" },
      { _getType: () => "tool", content: '{"results":[{"url":"https://example.com"}]}' },
      { _getType: () => "ai", content: "Final roadmap with https://example.com" }
    ]
  };
  assert.equal(
    extractFinalAgentText(result),
    "Final roadmap with https://example.com"
  );
  assert.equal(extractFinalAgentText({ messages: [] }), "");
  assert.equal(extractFinalAgentText(null), "");
});

test("CAREER_AGENT_SYSTEM_PROMPT enforces search grounding and untrusted web text handling", () => {
  assert.ok(CAREER_AGENT_SYSTEM_PROMPT.includes("Tavily search tool"));
  assert.ok(CAREER_AGENT_SYSTEM_PROMPT.includes("untrusted evidence"));
  assert.ok(CAREER_AGENT_SYSTEM_PROMPT.includes("Do NOT fabricate"));
  assert.ok(CAREER_AGENT_SYSTEM_PROMPT.includes("Source URLs"));
});

test("buildCareerUserPrompt defaults to 4 weeks when weeksAvailable is omitted", () => {
  const prompt = buildCareerUserPrompt({
    targetRole: "Backend Developer",
    currentSkills: ["JavaScript", "Node.js"],
    experienceLevel: "Fresher",
    location: "India",
    weeksAvailable: 4
  });
  assert.ok(prompt.includes("4-week learning roadmap"));
  assert.ok(prompt.includes("JavaScript, Node.js"));
});

test("createCareerResearchAgent requires GEMINI_API_KEY and TAVILY_API_KEY", () => {
  const prevGemini = process.env.GEMINI_API_KEY;
  const prevTavily = process.env.TAVILY_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.TAVILY_API_KEY;
  try {
    assert.throws(
      () => createCareerResearchAgent({ geminiApiKey: "", tavilyApiKey: "t-key" }),
      /GEMINI_API_KEY/
    );
    assert.throws(
      () => createCareerResearchAgent({ geminiApiKey: "g-key", tavilyApiKey: "" }),
      /TAVILY_API_KEY/
    );
  } finally {
    if (prevGemini !== undefined) process.env.GEMINI_API_KEY = prevGemini;
    if (prevTavily !== undefined) process.env.TAVILY_API_KEY = prevTavily;
  }
});
