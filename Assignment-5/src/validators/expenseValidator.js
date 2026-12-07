/**
 * Validates the POST /expenses/chat request payload.
 * Rejects non-object bodies, blank/non-string prompts, and invalid allowExpenseWrite flags.
 *
 * @param {unknown} body
 * @returns {{ valid: true, data: { prompt: string, allowExpenseWrite: boolean } } | { valid: false, error: string }}
 */
export function validateExpenseRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const { prompt, allowExpenseWrite } = body;
  if (typeof prompt !== "string" || prompt.trim().length === 0) {
    return {
      valid: false,
      error: "Field 'prompt' must be a non-empty string."
    };
  }

  if (
    allowExpenseWrite !== undefined &&
    typeof allowExpenseWrite !== "boolean"
  ) {
    return {
      valid: false,
      error: "Optional field 'allowExpenseWrite' must be a boolean."
    };
  }

  return {
    valid: true,
    data: {
      prompt: prompt.trim(),
      allowExpenseWrite: allowExpenseWrite === true
    }
  };
}
