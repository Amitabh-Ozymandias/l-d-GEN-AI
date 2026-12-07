import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { runWithWriteAuthorization } from "../src/context/requestAuthContext.js";
import {
  calculateBudgetStatus,
  calculateCategoryExpenses,
  calculateExpenseBreakdown,
  calculateTotalExpenses,
  createExpenseStore,
  INITIAL_EXPENSES
} from "../src/data/expenseStore.js";
import { createExpenseAssistant } from "../src/services/expenseAgent.js";
import { createExpenseTools } from "../src/tools/expenseTools.js";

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

test("deterministic calculations match reference values, unknown categories, and edge cases", () => {
  const total = calculateTotalExpenses();
  assert.equal(total.totalExpenses, 13500);
  assert.equal(total.transactionCount, 10);

  assert.equal(calculateCategoryExpenses("food").total, 2200);
  assert.equal(calculateCategoryExpenses("  TRAVEL ").total, 1800);
  assert.equal(calculateCategoryExpenses("shopping").total, 5500);
  assert.equal(calculateCategoryExpenses("entertainment").total, 2200);
  assert.equal(calculateCategoryExpenses("utilities").total, 1800);

  const rent = calculateCategoryExpenses("rent");
  assert.equal(rent.found, false);
  assert.equal(rent.total, 0);

  const breakdown = calculateExpenseBreakdown();
  assert.equal(breakdown.totalExpenses, 13500);
  assert.deepEqual(breakdown.highestCategory, {
    category: "shopping",
    total: 5500
  });

  const budget = calculateBudgetStatus({ proposedAmount: 8000 });
  assert.equal(budget.monthlyBudget, 20000);
  assert.equal(budget.totalExpenses, 13500);
  assert.equal(budget.remainingBudget, 6500);
  assert.equal(budget.wouldExceedBudget, true);
  assert.equal(budget.exceedsBudgetBy, 1500);

  // Empty data and budget exceeded edge cases
  assert.equal(calculateTotalExpenses([]).totalExpenses, 0);
  const overBudget = calculateBudgetStatus(
    {},
    [{ id: 1, category: "shopping", amount: 25000 }],
    20000
  );
  assert.equal(overBudget.isOverBudget, true);
  assert.equal(overBudget.overBudgetBy, 5000);
});

test("Zod tools execute independently and enforce write authorization for add_expense", async () => {
  const store = createExpenseStore();
  const tools = createExpenseTools(store);
  const byName = Object.fromEntries(tools.map((t) => [t.name, t]));

  const totalRes = JSON.parse(await byName.get_total_expenses.invoke({}));
  assert.equal(totalRes.totalExpenses, 13500);

  const foodRes = JSON.parse(
    await byName.get_category_expenses.invoke({ category: "food" })
  );
  assert.equal(foodRes.total, 2200);

  const breakdownRes = JSON.parse(
    await byName.get_expense_breakdown.invoke({})
  );
  assert.equal(breakdownRes.highestCategory.category, "shopping");

  const budgetRes = JSON.parse(
    await byName.get_budget_status.invoke({ proposedAmount: 8000 })
  );
  assert.equal(budgetRes.exceedsBudgetBy, 1500);

  // Invalid Zod inputs for add_expense and get_category_expenses
  await assert.rejects(() =>
    byName.get_category_expenses.invoke({ category: "" })
  );
  await assert.rejects(() =>
    byName.add_expense.invoke({ category: "food", amount: -100 })
  );
  await assert.rejects(() =>
    byName.add_expense.invoke({ category: "food", amount: 0 })
  );

  // Unauthorized add_expense call must be blocked in application logic
  const unauthorized = JSON.parse(
    await runWithWriteAuthorization(false, () =>
      byName.add_expense.invoke({ category: "food", amount: 500 })
    )
  );
  assert.equal(unauthorized.added, false);
  assert.ok(unauthorized.error.includes("Unauthorized"));
  assert.equal(store.getTotalExpenses().totalExpenses, 13500);

  // Authorized add_expense call succeeds without mutating INITIAL_EXPENSES
  const authorized = JSON.parse(
    await runWithWriteAuthorization(true, () =>
      byName.add_expense.invoke({ category: "food", amount: 500 })
    )
  );
  assert.equal(authorized.added, true);
  assert.equal(authorized.newTotalExpenses, 14000);
  assert.equal(authorized.newRemainingBudget, 6000);
  assert.ok(authorized.note.includes("reset when the server restarts"));
  assert.equal(INITIAL_EXPENSES.length, 10);
});

test("POST /expenses/chat validates inputs and handles 200/400/502 responses", async () => {
  let assistantCalls = 0;
  const app = createApp({
    askExpenseAssistant: async ({ prompt, allowExpenseWrite }) => {
      assistantCalls += 1;
      return `Prompt=${prompt};Write=${allowExpenseWrite}`;
    }
  });

  await withServer(app, async (baseUrl) => {
    const invalidPayloads = [
      { prompt: "" },
      { prompt: "   " },
      { prompt: 42 },
      { prompt: "Add food", allowExpenseWrite: "yes" },
      {},
      []
    ];

    for (const payload of invalidPayloads) {
      const res = await fetch(`${baseUrl}/expenses/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      assert.equal(res.status, 400);
    }

    const malformed = await fetch(`${baseUrl}/expenses/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json"
    });
    assert.equal(malformed.status, 400);
    assert.equal(assistantCalls, 0);

    const okRes = await fetch(`${baseUrl}/expenses/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: "  How much have I spent?  ",
        allowExpenseWrite: true
      })
    });
    assert.equal(okRes.status, 200);
    const body = await okRes.json();
    assert.deepEqual(body, {
      response: "Prompt=How much have I spent?;Write=true"
    });
  });

  const failingApp = createApp({
    askExpenseAssistant: async () => {
      throw new Error("Upstream error with secret detail");
    }
  });

  await withServer(failingApp, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/expenses/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "How much budget remains?" })
    });
    assert.equal(res.status, 502);
    const body = await res.json();
    assert.ok(!body.error.includes("secret detail"));
  });
});

test("createExpenseAssistant requires GEMINI_API_KEY", () => {
  const prev = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    assert.throws(() => createExpenseAssistant({ apiKey: "" }), /GEMINI_API_KEY/);
  } finally {
    if (prev !== undefined) process.env.GEMINI_API_KEY = prev;
  }
});
