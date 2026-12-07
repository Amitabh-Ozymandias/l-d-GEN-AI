export const CURRENCY = "INR";

export const products = Object.freeze([
  Object.freeze({
    id: 1,
    name: "Lenovo IdeaPad",
    category: "laptop",
    price: 45000,
    stock: 8,
    ram: "8GB"
  }),
  Object.freeze({
    id: 2,
    name: "ASUS Vivobook",
    category: "laptop",
    price: 55000,
    stock: 5,
    ram: "16GB"
  }),
  Object.freeze({
    id: 3,
    name: "MacBook Air",
    category: "laptop",
    price: 90000,
    stock: 3,
    ram: "16GB"
  }),
  Object.freeze({
    id: 4,
    name: "Dell Inspiron",
    category: "laptop",
    price: 60000,
    stock: 0,
    ram: "16GB"
  }),
  Object.freeze({
    id: 5,
    name: "Logitech Mouse",
    category: "accessories",
    price: 1500,
    stock: 20
  }),
  Object.freeze({
    id: 6,
    name: "Mechanical Keyboard",
    category: "accessories",
    price: 3500,
    stock: 12
  })
]);

/**
 * Safely parses a RAM string such as "16GB" into numeric gigabytes.
 * Returns null if missing or unparseable (e.g., accessories without a ram field).
 *
 * @param {string | undefined} ramValue
 * @returns {number | null}
 */
export function parseRamGB(ramValue) {
  if (typeof ramValue !== "string") {
    return null;
  }
  const match = ramValue.trim().match(/^(\d+(?:\.\d+)?)\s*gb$/i);
  if (!match) {
    return null;
  }
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) ? parsed : null;
}

function formatProduct(product) {
  return {
    ...product,
    currency: CURRENCY,
    inStock: product.stock > 0
  };
}

/**
 * Looks up a product by name (case-insensitive, trimmed).
 * Tries exact match first, then substring match.
 *
 * @param {string} rawProductName
 */
export function searchProduct(rawProductName) {
  const normalized =
    typeof rawProductName === "string" ? rawProductName.trim().toLowerCase() : "";

  if (!normalized) {
    return {
      found: false,
      message: "Product name must be a non-empty string."
    };
  }

  const exact = products.find((p) => p.name.toLowerCase() === normalized);
  if (exact) {
    return { found: true, product: formatProduct(exact) };
  }

  const partialMatches = products.filter((p) =>
    p.name.toLowerCase().includes(normalized)
  );
  if (partialMatches.length === 1) {
    return { found: true, product: formatProduct(partialMatches[0]) };
  }
  if (partialMatches.length > 1) {
    return {
      found: true,
      multipleMatches: true,
      products: partialMatches.map(formatProduct)
    };
  }

  return {
    found: false,
    message: `No product found matching '${rawProductName.trim()}'.`
  };
}

/**
 * Filters products deterministically by category, inclusive maxPrice, and optional minRamGB.
 * Returns matching products with stock metadata so the agent can disclose out-of-stock items.
 *
 * @param {{ category: string, maxPrice?: number, minRamGB?: number }} criteria
 */
export function filterProducts({ category, maxPrice, minRamGB }) {
  const normalizedCategory =
    typeof category === "string" ? category.trim().toLowerCase() : "";

  if (!normalizedCategory) {
    return {
      count: 0,
      products: [],
      message: "Category must be a non-empty string."
    };
  }

  const matches = products
    .filter((product) => {
      if (product.category.toLowerCase() !== normalizedCategory) {
        return false;
      }

      if (typeof maxPrice === "number" && product.price > maxPrice) {
        return false;
      }

      if (typeof minRamGB === "number") {
        const ramGB = parseRamGB(product.ram);
        if (ramGB === null || ramGB < minRamGB) {
          return false;
        }
      }

      return true;
    })
    .map(formatProduct);

  return {
    currency: CURRENCY,
    category: normalizedCategory,
    count: matches.length,
    products: matches
  };
}

/**
 * Checks stock availability for a product by name.
 *
 * @param {string} rawProductName
 */
export function checkStock(rawProductName) {
  const result = searchProduct(rawProductName);
  if (!result.found) {
    return {
      found: false,
      inStock: false,
      stock: 0,
      message: result.message
    };
  }

  if (result.multipleMatches) {
    return {
      found: true,
      multipleMatches: true,
      items: result.products.map((p) => ({
        name: p.name,
        stock: p.stock,
        inStock: p.inStock
      }))
    };
  }

  const { product } = result;
  return {
    found: true,
    name: product.name,
    price: product.price,
    currency: CURRENCY,
    stock: product.stock,
    inStock: product.inStock
  };
}

/**
 * Bonus: Calculates combined price of selected products and quantities,
 * checks stock sufficiency, and optionally compares against a budget.
 *
 * @param {{ items: Array<{ productName: string, quantity: number }>, budget?: number }} params
 */
export function calculateBundleCost({ items, budget }) {
  if (!Array.isArray(items) || items.length === 0) {
    return { valid: false, message: "At least one product item is required." };
  }

  const lineItems = [];
  let totalCost = 0;
  let allInStockForRequestedQuantity = true;

  for (const item of items) {
    const lookup = searchProduct(item.productName);
    if (!lookup.found || lookup.multipleMatches) {
      return {
        valid: false,
        message: `Could not uniquely resolve product '${item.productName}'.`
      };
    }

    const { product } = lookup;
    const subtotal = product.price * item.quantity;
    const sufficientStock = product.stock >= item.quantity;
    if (!sufficientStock) {
      allInStockForRequestedQuantity = false;
    }

    totalCost += subtotal;
    lineItems.push({
      name: product.name,
      unitPrice: product.price,
      quantity: item.quantity,
      subtotal,
      availableStock: product.stock,
      sufficientStock
    });
  }

  const summary = {
    valid: true,
    currency: CURRENCY,
    items: lineItems,
    totalCost,
    allInStockForRequestedQuantity
  };

  if (typeof budget === "number" && Number.isFinite(budget)) {
    const difference = budget - totalCost;
    summary.budget = budget;
    summary.withinBudget = difference >= 0;
    summary.remainingBudget = difference >= 0 ? difference : 0;
    summary.exceedsBudgetBy = difference < 0 ? Math.abs(difference) : 0;
  }

  return summary;
}
