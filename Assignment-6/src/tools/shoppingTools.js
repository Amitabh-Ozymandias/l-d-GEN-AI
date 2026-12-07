import { tool } from "langchain";
import { z } from "zod";
import {
  calculateBundleCost,
  checkStock,
  filterProducts,
  searchProduct
} from "../data/catalogue.js";

export const searchProductTool = tool(
  async ({ productName }) => {
    console.log(`[Tool] search_product executed with productName="${productName}"`);
    return JSON.stringify(searchProduct(productName));
  },
  {
    name: "search_product",
    description:
      "Searches the internal store catalogue for a specific product by name and returns its price in INR, stock count, and specifications.",
    schema: z.object({
      productName: z
        .string()
        .trim()
        .min(1, "Product name must be a non-empty string.")
        .describe("The product name to look up in the store catalogue.")
    })
  }
);

export const filterProductsTool = tool(
  async ({ category, maxPrice, minRamGB }) => {
    console.log(
      `[Tool] filter_products executed with category="${category}", maxPrice=${maxPrice ?? "none"}, minRamGB=${minRamGB ?? "none"}`
    );
    return JSON.stringify(filterProducts({ category, maxPrice, minRamGB }));
  },
  {
    name: "filter_products",
    description:
      "Filters internal store products by category (e.g., laptop, accessories), inclusive maxPrice in INR, and optional minimum RAM in GB. Returns matching products including stock counts.",
    schema: z.object({
      category: z
        .string()
        .trim()
        .min(1, "Category must be a non-empty string.")
        .describe("Product category to filter (e.g., laptop, accessories)."),
      maxPrice: z
        .number()
        .finite()
        .nonnegative()
        .optional()
        .describe("Optional inclusive maximum price in INR."),
      minRamGB: z
        .number()
        .finite()
        .positive()
        .optional()
        .describe("Optional minimum RAM capacity in GB (e.g., 8 or 16).")
    })
  }
);

export const checkStockTool = tool(
  async ({ productName }) => {
    console.log(`[Tool] check_stock executed with productName="${productName}"`);
    return JSON.stringify(checkStock(productName));
  },
  {
    name: "check_stock",
    description:
      "Checks internal store stock availability for a specific product by name.",
    schema: z.object({
      productName: z
        .string()
        .trim()
        .min(1, "Product name must be a non-empty string.")
        .describe("The product name whose stock availability should be checked.")
    })
  }
);

export const calculateBundleCostTool = tool(
  async ({ items, budget }) => {
    console.log(
      `[Tool] calculate_bundle_cost executed with ${items.length} item(s), budget=${budget ?? "none"}`
    );
    return JSON.stringify(calculateBundleCost({ items, budget }));
  },
  {
    name: "calculate_bundle_cost",
    description:
      "Calculates the deterministic combined price in INR of multiple selected store products and quantities, checks stock sufficiency, and optionally checks whether the total fits within a budget.",
    schema: z.object({
      items: z
        .array(
          z.object({
            productName: z.string().trim().min(1),
            quantity: z.number().int().positive()
          })
        )
        .min(1, "At least one item is required."),
      budget: z
        .number()
        .finite()
        .nonnegative()
        .optional()
        .describe("Optional budget in INR to compare against the combined cost.")
    })
  }
);

export const internalShoppingTools = [
  searchProductTool,
  filterProductsTool,
  checkStockTool,
  calculateBundleCostTool
];
