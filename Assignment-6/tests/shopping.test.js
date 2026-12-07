import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import {
  calculateBundleCost,
  checkStock,
  filterProducts,
  parseRamGB,
  searchProduct
} from "../src/data/catalogue.js";
import { SHOPPING_SYSTEM_PROMPT } from "../src/prompts/shoppingPrompt.js";
import {
  createShoppingAdvisor,
  extractFinalAgentText
} from "../src/services/shoppingAgent.js";
import {
  calculateBundleCostTool,
  checkStockTool,
  filterProductsTool,
  searchProductTool
} from "../src/tools/shoppingTools.js";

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

test("catalogue business functions handle lookup, inclusive maxPrice, RAM parsing, stock, and bundles", () => {
  assert.equal(parseRamGB("16GB"), 16);
  assert.equal(parseRamGB(undefined), null);

  const macbook = searchProduct("  macbook air ");
  assert.equal(macbook.found, true);
  assert.equal(macbook.product.price, 90000);
  assert.equal(macbook.product.inStock, true);

  const unknown = searchProduct("HP Spectre");
  assert.equal(unknown.found, false);

  // Inclusive maxPrice=60000 returns Lenovo (45k), ASUS (55k), Dell (60k, stock 0)
  const under60k = filterProducts({ category: "laptop", maxPrice: 60000 });
  assert.equal(under60k.count, 3);
  const dell = under60k.products.find((p) => p.name === "Dell Inspiron");
  assert.equal(dell.stock, 0);
  assert.equal(dell.inStock, false);

  // Filter with minRamGB=16 excludes Lenovo (8GB) and accessories (no ram)
  const ram16Under60k = filterProducts({
    category: "laptop",
    maxPrice: 60000,
    minRamGB: 16
  });
  assert.equal(ram16Under60k.count, 2);

  assert.equal(
    filterProducts({ category: "accessories", minRamGB: 8 }).count,
    0
  );
  assert.equal(
    filterProducts({ category: "laptop", minRamGB: 32 }).count,
    0
  );

  assert.equal(checkStock("Dell Inspiron").inStock, false);
  assert.equal(checkStock("Logitech Mouse").inStock, true);

  // Bonus bundle calculation
  const bundle = calculateBundleCost({
    items: [
      { productName: "ASUS Vivobook", quantity: 1 },
      { productName: "Logitech Mouse", quantity: 1 },
      { productName: "Mechanical Keyboard", quantity: 1 }
    ],
    budget: 60000
  });
  assert.equal(bundle.valid, true);
  assert.equal(bundle.totalCost, 60000);
  assert.equal(bundle.withinBudget, true);
  assert.equal(bundle.allInStockForRequestedQuantity, true);

  const overBundle = calculateBundleCost({
    items: [{ productName: "MacBook Air", quantity: 1 }],
    budget: 60000
  });
  assert.equal(overBundle.withinBudget, false);
  assert.equal(overBundle.exceedsBudgetBy, 30000);
});

test("Zod shopping tools execute and validate inputs independently", async () => {
  const macRes = JSON.parse(
    await searchProductTool.invoke({ productName: "MacBook Air" })
  );
  assert.equal(macRes.product.price, 90000);

  const filterRes = JSON.parse(
    await filterProductsTool.invoke({
      category: "laptop",
      maxPrice: 60000,
      minRamGB: 16
    })
  );
  assert.equal(filterRes.count, 2);

  const stockRes = JSON.parse(
    await checkStockTool.invoke({ productName: "Dell Inspiron" })
  );
  assert.equal(stockRes.inStock, false);

  const bundleRes = JSON.parse(
    await calculateBundleCostTool.invoke({
      items: [
        { productName: "Lenovo IdeaPad", quantity: 1 },
        { productName: "Logitech Mouse", quantity: 1 }
      ],
      budget: 50000
    })
  );
  assert.equal(bundleRes.totalCost, 46500);
  assert.equal(bundleRes.withinBudget, true);

  // Invalid Zod inputs reject
  await assert.rejects(() => searchProductTool.invoke({ productName: "" }));
  await assert.rejects(() =>
    filterProductsTool.invoke({ category: "laptop", maxPrice: -500 })
  );
  await assert.rejects(() =>
    calculateBundleCostTool.invoke({
      items: [{ productName: "ASUS Vivobook", quantity: 0 }]
    })
  );
});

test("POST /shopping/chat validates payloads and handles 200/400/502 responses", async () => {
  let advisorCalls = 0;
  const app = createApp({
    askShoppingAdvisor: async (prompt) => {
      advisorCalls += 1;
      return `Advisor reply for: ${prompt}`;
    }
  });

  await withServer(app, async (baseUrl) => {
    for (const payload of [{ prompt: "" }, { prompt: "   " }, { prompt: 99 }, {}, []]) {
      const res = await fetch(`${baseUrl}/shopping/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      assert.equal(res.status, 400);
    }

    const malformed = await fetch(`${baseUrl}/shopping/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json"
    });
    assert.equal(malformed.status, 400);
    assert.equal(advisorCalls, 0);

    const okRes = await fetch(`${baseUrl}/shopping/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "  Price of MacBook Air?  " })
    });
    assert.equal(okRes.status, 200);
    const body = await okRes.json();
    assert.deepEqual(body, { response: "Advisor reply for: Price of MacBook Air?" });
  });

  const failingApp = createApp({
    askShoppingAdvisor: async () => {
      throw new Error("Upstream failure with secret detail");
    }
  });

  await withServer(failingApp, async (baseUrl) => {
    const res = await fetch(`${baseUrl}/shopping/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "Compare ASUS Vivobook online" })
    });
    assert.equal(res.status, 502);
    const body = await res.json();
    assert.ok(!body.error.includes("secret detail"));
  });
});

test("prompt rules, final text extraction, and credential checks", () => {
  assert.ok(SHOPPING_SYSTEM_PROMPT.includes("NEVER recommend an out-of-stock product"));
  assert.ok(SHOPPING_SYSTEM_PROMPT.includes("Tavily search ONLY"));
  assert.ok(SHOPPING_SYSTEM_PROMPT.includes("like-for-like"));

  const final = extractFinalAgentText({
    messages: [
      { role: "user", content: "Price of MacBook Air?" },
      { _getType: () => "tool", content: '{"price":90000}' },
      { _getType: () => "ai", content: "MacBook Air costs INR 90,000." }
    ]
  });
  assert.equal(final, "MacBook Air costs INR 90,000.");

  const prevG = process.env.GEMINI_API_KEY;
  const prevT = process.env.TAVILY_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.TAVILY_API_KEY;
  try {
    assert.throws(
      () => createShoppingAdvisor({ geminiApiKey: "", tavilyApiKey: "t-key" }),
      /GEMINI_API_KEY/
    );
    assert.throws(
      () => createShoppingAdvisor({ geminiApiKey: "g-key", tavilyApiKey: "" }),
      /TAVILY_API_KEY/
    );
  } finally {
    if (prevG !== undefined) process.env.GEMINI_API_KEY = prevG;
    if (prevT !== undefined) process.env.TAVILY_API_KEY = prevT;
  }
});
