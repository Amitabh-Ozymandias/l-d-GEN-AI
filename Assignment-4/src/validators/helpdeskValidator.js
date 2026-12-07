/**
 * Validates the POST /helpdesk/chat request payload.
 * Rejects non-object bodies and missing, non-string, or blank prompts.
 *
 * @param {unknown} body
 * @returns {{ valid: true, data: { prompt: string } } | { valid: false, error: string }}
 */
export function validateHelpdeskRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const { prompt } = body;
  if (typeof prompt !== "string" || prompt.trim().length === 0) {
    return {
      valid: false,
      error: "Field 'prompt' must be a non-empty string."
    };
  }

  return {
    valid: true,
    data: { prompt: prompt.trim() }
  };
}
