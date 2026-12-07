export const ALLOWED_TONES = Object.freeze([
  "professional",
  "friendly",
  "apologetic"
]);

/**
 * Validates the POST /support/reply request payload.
 * Rejects non-object bodies, non-string or blank fields, and unsupported tones.
 *
 * @param {unknown} body
 * @returns {{ valid: true, data: { customerName: string, complaint: string, tone: string } } | { valid: false, error: string }}
 */
export function validateSupportRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const { customerName, complaint, tone } = body;

  if (typeof customerName !== "string" || customerName.trim().length === 0) {
    return {
      valid: false,
      error: "Field 'customerName' must be a non-empty string."
    };
  }

  if (typeof complaint !== "string" || complaint.trim().length === 0) {
    return {
      valid: false,
      error: "Field 'complaint' must be a non-empty string."
    };
  }

  if (typeof tone !== "string" || tone.trim().length === 0) {
    return {
      valid: false,
      error: "Field 'tone' must be a non-empty string."
    };
  }

  const normalizedTone = tone.trim();
  if (!ALLOWED_TONES.includes(normalizedTone)) {
    return {
      valid: false,
      error: `Unsupported tone '${normalizedTone}'. Allowed tones are: ${ALLOWED_TONES.join(", ")}.`
    };
  }

  return {
    valid: true,
    data: {
      customerName: customerName.trim(),
      complaint: complaint.trim(),
      tone: normalizedTone
    }
  };
}
