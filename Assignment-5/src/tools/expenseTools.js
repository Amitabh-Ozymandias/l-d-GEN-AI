import { tool } from "langchain";
import { z } from "zod";
import { isWriteAuthorized } from "../context/requestAuthContext.js";

/**
 * Creates the four required read-only expense tools plus the bonus add_expense tool
 * bound to the provided expense store.
 *
 * @param {ReturnType<import("../data/expenseStore.js").createExpenseStore>} store
 */
export function createExpenseTools(store) {
  const getTotalExpensesTool = tool(
    async () => {
      console.log("[Tool] get_total_expenses executed with {}");
      return JSON.stringify(store.getTotalExpenses());
    },
    {
      name: "get_total_expenses",
      description:
        "Returns the total expenditure in INR across all recorded expenses for the month.",
      schema: z.object({})
    }
  );

  const getCategoryExpensesTool = tool(
    async ({ category }) => {
      console.log(
        `[Tool] get_category_expenses executed with category="${category}"`
      );
      return JSON.stringify(store.getCategoryExpenses(category));
    },
    {
      name: "get_category_expenses",
      description:
        "Returns the total expenditure in INR for a specific expense category, or indicates if no expenses exist for that category.",
      schema: z.object({
        category: z
          .string()
          .trim()
          .min(1, "Category must be a non-empty string.")
          .describe("The expense category to look up (e.g., food, travel, shopping, entertainment, utilities).")
      })
    }
  );

  const getExpenseBreakdownTool = tool(
    async () => {
      console.log("[Tool] get_expense_breakdown executed with {}");
      return JSON.stringify(store.getExpenseBreakdown());
    },
    {
      name: "get_expense_breakdown",
      description:
        "Returns spending grouped by category in INR, sorted from highest to lowest, along with the highest spending category.",
      schema: z.object({})
    }
  );

  const getBudgetStatusTool = tool(
    async ({ proposedAmount }) => {
      console.log(
        `[Tool] get_budget_status executed with proposedAmount=${proposedAmount ?? "none"}`
      );
      return JSON.stringify(store.getBudgetStatus({ proposedAmount }));
    },
    {
      name: "get_budget_status",
      description:
        "Returns the monthly budget, total expenditure, and remaining balance in INR. Optionally accepts a proposedAmount to check whether a planned purchase fits within or exceeds the remaining budget.",
      schema: z.object({
        proposedAmount: z
          .number()
          .finite()
          .nonnegative()
          .optional()
          .describe(
            "Optional additional expense amount in INR to check against the remaining budget."
          )
      })
    }
  );

  const addExpenseTool = tool(
    async ({ category, amount }) => {
      console.log(
        `[Tool] add_expense executed with category="${category}", amount=${amount}`
      );
      const authorized = isWriteAuthorized();
      return JSON.stringify(store.addExpense({ category, amount }, { authorized }));
    },
    {
      name: "add_expense",
      description:
        "Adds a new expense in INR to the in-memory store. Requires explicit user authorization and a positive amount. Changes reset when the server restarts.",
      schema: z.object({
        category: z
          .string()
          .trim()
          .min(1, "Category must be a non-empty string.")
          .describe("Expense category (e.g., food, travel, shopping)."),
        amount: z
          .number()
          .finite()
          .positive("Amount must be a positive number.")
          .describe("Positive expense amount in INR.")
      })
    }
  );

  return [
    getTotalExpensesTool,
    getCategoryExpensesTool,
    getExpenseBreakdownTool,
    getBudgetStatusTool,
    addExpenseTool
  ];
}
