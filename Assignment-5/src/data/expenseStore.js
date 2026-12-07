export const INITIAL_EXPENSES = Object.freeze([
  Object.freeze({ id: 1, category: "food", amount: 450 }),
  Object.freeze({ id: 2, category: "travel", amount: 1200 }),
  Object.freeze({ id: 3, category: "shopping", amount: 2500 }),
  Object.freeze({ id: 4, category: "food", amount: 800 }),
  Object.freeze({ id: 5, category: "entertainment", amount: 1500 }),
  Object.freeze({ id: 6, category: "travel", amount: 600 }),
  Object.freeze({ id: 7, category: "food", amount: 950 }),
  Object.freeze({ id: 8, category: "shopping", amount: 3000 }),
  Object.freeze({ id: 9, category: "utilities", amount: 1800 }),
  Object.freeze({ id: 10, category: "entertainment", amount: 700 })
]);

export const MONTHLY_BUDGET = 20000;
export const CURRENCY = "INR";

/**
 * Calculates total expenditure across the provided expenses array.
 *
 * @param {Array<{ id: number, category: string, amount: number }>} [expenseList]
 */
export function calculateTotalExpenses(expenseList = INITIAL_EXPENSES) {
  const totalExpenses = expenseList.reduce((sum, item) => sum + item.amount, 0);
  return {
    currency: CURRENCY,
    totalExpenses,
    transactionCount: expenseList.length
  };
}

/**
 * Calculates total expenditure for a specific category (case-insensitive).
 * Returns a consistent not-found result if no expenses match the category.
 *
 * @param {string} rawCategory
 * @param {Array<{ id: number, category: string, amount: number }>} [expenseList]
 */
export function calculateCategoryExpenses(
  rawCategory,
  expenseList = INITIAL_EXPENSES
) {
  const normalized =
    typeof rawCategory === "string" ? rawCategory.trim().toLowerCase() : "";

  if (!normalized) {
    return {
      found: false,
      category: "",
      currency: CURRENCY,
      total: 0,
      transactionCount: 0,
      message: "Category must be a non-empty string."
    };
  }

  const matching = expenseList.filter(
    (item) => item.category.toLowerCase() === normalized
  );

  if (matching.length === 0) {
    return {
      found: false,
      category: normalized,
      currency: CURRENCY,
      total: 0,
      transactionCount: 0,
      message: `No recorded expenses found for category '${normalized}'.`
    };
  }

  const total = matching.reduce((sum, item) => sum + item.amount, 0);
  return {
    found: true,
    category: normalized,
    currency: CURRENCY,
    total,
    transactionCount: matching.length
  };
}

/**
 * Groups expenses by category (accumulating amounts, not counting records)
 * and identifies the highest spending category.
 *
 * @param {Array<{ id: number, category: string, amount: number }>} [expenseList]
 */
export function calculateExpenseBreakdown(expenseList = INITIAL_EXPENSES) {
  const totalsByCategory = expenseList.reduce((acc, item) => {
    const key = item.category.toLowerCase();
    acc[key] = (acc[key] ?? 0) + item.amount;
    return acc;
  }, {});

  const categories = Object.entries(totalsByCategory)
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);

  const totalExpenses = categories.reduce((sum, item) => sum + item.total, 0);

  return {
    currency: CURRENCY,
    totalExpenses,
    categories,
    highestCategory: categories.length > 0 ? categories[0] : null
  };
}

/**
 * Computes budget, total expenditure, remaining balance, and optional
 * deterministic projection for a proposed additional expense.
 *
 * @param {{ proposedAmount?: number }} [options]
 * @param {Array<{ id: number, category: string, amount: number }>} [expenseList]
 * @param {number} [monthlyBudget]
 */
export function calculateBudgetStatus(
  { proposedAmount } = {},
  expenseList = INITIAL_EXPENSES,
  monthlyBudget = MONTHLY_BUDGET
) {
  const { totalExpenses } = calculateTotalExpenses(expenseList);
  const remainingBudget = monthlyBudget - totalExpenses;
  const isOverBudget = remainingBudget < 0;

  const status = {
    currency: CURRENCY,
    monthlyBudget,
    totalExpenses,
    remainingBudget,
    isOverBudget,
    overBudgetBy: isOverBudget ? Math.abs(remainingBudget) : 0
  };

  if (typeof proposedAmount === "number" && Number.isFinite(proposedAmount)) {
    const projectedRemaining = remainingBudget - proposedAmount;
    const wouldExceedBudget = projectedRemaining < 0;
    status.proposedAmount = proposedAmount;
    status.projectedRemainingAfterProposed = projectedRemaining;
    status.wouldExceedBudget = wouldExceedBudget;
    status.exceedsBudgetBy = wouldExceedBudget
      ? Math.abs(projectedRemaining)
      : 0;
  }

  return status;
}

/**
 * Creates a mutable in-memory expense store initialized from starter data
 * without mutating INITIAL_EXPENSES.
 */
export function createExpenseStore(
  initialData = INITIAL_EXPENSES,
  monthlyBudget = MONTHLY_BUDGET
) {
  const records = initialData.map((item) => ({ ...item }));

  return {
    getTotalExpenses: () => calculateTotalExpenses(records),
    getCategoryExpenses: (category) =>
      calculateCategoryExpenses(category, records),
    getExpenseBreakdown: () => calculateExpenseBreakdown(records),
    getBudgetStatus: (options) =>
      calculateBudgetStatus(options, records, monthlyBudget),
    addExpense: ({ category, amount }, { authorized } = {}) => {
      if (authorized !== true) {
        return {
          added: false,
          error:
            "Unauthorized: adding an expense requires explicit user authorization (allowExpenseWrite: true)."
        };
      }

      if (typeof category !== "string" || category.trim().length === 0) {
        return {
          added: false,
          error: "Category must be a non-empty string."
        };
      }

      if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
        return {
          added: false,
          error: "Amount must be a positive finite number."
        };
      }

      const nextId =
        records.length > 0 ? Math.max(...records.map((r) => r.id)) + 1 : 1;
      const newRecord = {
        id: nextId,
        category: category.trim().toLowerCase(),
        amount
      };
      records.push(newRecord);

      const budget = calculateBudgetStatus({}, records, monthlyBudget);
      return {
        added: true,
        expense: newRecord,
        currency: CURRENCY,
        newTotalExpenses: budget.totalExpenses,
        newRemainingBudget: budget.remainingBudget,
        note: "This change is stored in memory only and will reset when the server restarts."
      };
    }
  };
}
