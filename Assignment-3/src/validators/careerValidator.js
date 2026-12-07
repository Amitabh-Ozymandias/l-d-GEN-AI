const REQUIRED_STRING_FIELDS = ["targetRole", "experienceLevel", "location"];
const DEFAULT_WEEKS = 4;
const MAX_WEEKS = 52;

/**
 * Validates the POST /career/analyze request payload.
 * Rejects missing/blank required strings, non-array or invalid currentSkills,
 * and invalid optional weeksAvailable with descriptive errors.
 *
 * @param {unknown} body
 * @returns {{ valid: true, data: { targetRole: string, currentSkills: string[], experienceLevel: string, location: string, weeksAvailable: number } } | { valid: false, error: string }}
 */
export function validateCareerRequest(body) {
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

  const { currentSkills } = body;
  if (!Array.isArray(currentSkills)) {
    return {
      valid: false,
      error: "Field 'currentSkills' must be an array of strings."
    };
  }

  const normalizedSkills = [];
  for (let i = 0; i < currentSkills.length; i += 1) {
    const skill = currentSkills[i];
    if (typeof skill !== "string" || skill.trim().length === 0) {
      return {
        valid: false,
        error: `Field 'currentSkills[${i}]' must be a non-empty string.`
      };
    }
    normalizedSkills.push(skill.trim());
  }

  let weeksAvailable = DEFAULT_WEEKS;
  if (body.weeksAvailable !== undefined) {
    if (
      typeof body.weeksAvailable !== "number" ||
      !Number.isInteger(body.weeksAvailable) ||
      body.weeksAvailable < 1 ||
      body.weeksAvailable > MAX_WEEKS
    ) {
      return {
        valid: false,
        error: `Optional field 'weeksAvailable' must be an integer between 1 and ${MAX_WEEKS}.`
      };
    }
    weeksAvailable = body.weeksAvailable;
  }

  return {
    valid: true,
    data: {
      ...normalized,
      currentSkills: normalizedSkills,
      weeksAvailable
    }
  };
}
