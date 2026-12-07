const REQUIRED_STRING_FIELDS = [
  "topic",
  "difficulty",
  "question",
  "candidateAnswer"
];

/**
 * Validates the POST /interview/evaluate request body.
 * Rejects non-object bodies, missing/non-string/whitespace-only required fields,
 * and invalid optional referenceAnswer values.
 *
 * @param {unknown} body
 * @returns {{ valid: true, data: { topic: string, difficulty: string, question: string, candidateAnswer: string, referenceAnswer?: string } } | { valid: false, error: string }}
 */
export function validateInterviewRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const normalized = {};
  for (const field of REQUIRED_STRING_FIELDS) {
    const value = body[field];
    if (typeof value !== "string" || value.trim().length === 0) {
      return {
        valid: false,
        error: `Field '${field}' must be a non-empty string.`
      };
    }
    normalized[field] = value.trim();
  }

  if (body.referenceAnswer !== undefined) {
    if (
      typeof body.referenceAnswer !== "string" ||
      body.referenceAnswer.trim().length === 0
    ) {
      return {
        valid: false,
        error: "Optional field 'referenceAnswer' must be a non-empty string when provided."
      };
    }
    normalized.referenceAnswer = body.referenceAnswer.trim();
  }

  return { valid: true, data: normalized };
}
