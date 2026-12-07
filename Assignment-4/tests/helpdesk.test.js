import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { lookupUniversityInformation } from "../src/data/universityInfo.js";
import { HELPDESK_SYSTEM_PROMPT } from "../src/prompts/helpdeskPrompt.js";
import {
  createHelpdeskAgent,
  extractFinalAgentText
} from "../src/services/helpdeskAgent.js";
import { getUniversityInformationTool } from "../src/tools/universityTool.js";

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

test("lookupUniversityInformation handles normalization, aliases, and unknown topics", () => {
  const library = lookupUniversityInformation("  LIBRARY  ");
  assert.equal(library.found, true);
  assert.equal(library.topic, "library");
  assert.equal(library.information, "The library is open from 8 AM to 10 PM.");

  const examAlias = lookupUniversityInformation("exams");
  assert.equal(examAlias.found, true);
  assert.equal(examAlias.topic, "examination");
  assert.equal(examAlias.information, "End-term examinations begin on December 15.");

  const unknown = lookupUniversityInformation("hostel wifi");
  assert.equal(unknown.found, false);
  assert.ok(unknown.information.includes("Information unavailable"));

  const blank = lookupUniversityInformation("   ");
  assert.equal(blank.found, false);
});

test("getUniversityInformationTool validates Zod schema and executes lookup", async () => {
  const attendanceResult = await getUniversityInformationTool.invoke({
    topic: "attendance"
  });
  assert.equal(
    attendanceResult,
    "Students must maintain a minimum attendance of 75%."
  );

  const unknownResult = await getUniversityInformationTool.invoke({
    topic: "hostel wifi"
  });
  assert.ok(unknownResult.includes("Information unavailable"));

  await assert.rejects(() =>
    getUniversityInformationTool.invoke({ topic: 123 })
  );
  await assert.rejects(() =>
    getUniversityInformationTool.invoke({ topic: "   " })
  );
});

test("rejects invalid payloads and malformed JSON with HTTP 400 before calling agent", async () => {
  let agentCalls = 0;
  const app = createApp({
    askHelpdesk: async () => {
      agentCalls += 1;
      return "Should not be called";
    }
  });

  const invalidPayloads = [
    { prompt: "" },
    { prompt: "   \n  " },
    { prompt: 123 },
    { prompt: null },
    {},
    []
  ];

  await withServer(app, async (baseUrl) => {
    for (const payload of invalidPayloads) {
      const res = await fetch(`${baseUrl}/helpdesk/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      assert.equal(res.status, 400);
      const body = await res.json();
      assert.equal(typeof body.error, "string");
      assert.ok(body.error.length > 0);
    }

    const malformedRes = await fetch(`${baseUrl}/helpdesk/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{invalid json"
    });
    assert.equal(malformedRes.status, 400);
  });

  assert.equal(agentCalls, 0);
});

test("returns { response } on HTTP 200 and generic HTTP 502 on upstream failure", async () => {
  const okApp = createApp({
    askHelpdesk: async (prompt) => {
      assert.equal(prompt, "What happens if my attendance is 70%?");
      return "  The university requires at least 75% attendance.  ";
    }
  });

  await withServer(okApp, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/helpdesk/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: "  What happens if my attendance is 70%?  "
      })
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(Object.keys(body), ["response"]);
    assert.equal(
      body.response,
      "The university requires at least 75% attendance."
    );
  });

  const failingApp = createApp({
    askHelpdesk: async () => {
      throw new Error("Upstream Gemini failure with internal detail");
    }
  });

  await withServer(failingApp, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/helpdesk/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "When must I pay fees?" })
    });
    assert.equal(res.status, 502);
    const body = await res.json();
    assert.equal(typeof body.error, "string");
    assert.ok(!body.error.includes("internal detail"));
  });
});

test("HELPDESK_SYSTEM_PROMPT requires tool use without pasting policy values", () => {
  assert.ok(HELPDESK_SYSTEM_PROMPT.includes("get_university_information"));
  assert.ok(!HELPDESK_SYSTEM_PROMPT.includes("December 15"));
  assert.ok(!HELPDESK_SYSTEM_PROMPT.includes("December 5"));
  assert.ok(!HELPDESK_SYSTEM_PROMPT.includes("8 AM to 10 PM"));
});

test("extractFinalAgentText returns only final assistant text and ignores tool messages", () => {
  const result = {
    messages: [
      { role: "user", content: "When must I pay fees?" },
      { _getType: () => "ai", content: "" },
      { _getType: () => "tool", content: "The semester fee payment deadline is December 5." },
      { _getType: () => "ai", content: "The semester fee payment deadline is December 5." }
    ]
  };
  assert.equal(
    extractFinalAgentText(result),
    "The semester fee payment deadline is December 5."
  );
  assert.equal(extractFinalAgentText({ messages: [] }), "");
});

test("createHelpdeskAgent requires GEMINI_API_KEY", () => {
  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    assert.throws(() => createHelpdeskAgent({ apiKey: "" }), /GEMINI_API_KEY/);
  } finally {
    if (prev !== undefined) process.env.GEMINI_API_KEY = prev;
  }
});
