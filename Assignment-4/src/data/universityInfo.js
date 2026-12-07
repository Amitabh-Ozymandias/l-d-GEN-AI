export const universityInformation = [
  {
    topic: "attendance",
    information: "Students must maintain a minimum attendance of 75%."
  },
  {
    topic: "examination",
    information: "End-term examinations begin on December 15."
  },
  {
    topic: "fees",
    information: "The semester fee payment deadline is December 5."
  },
  {
    topic: "library",
    information: "The library is open from 8 AM to 10 PM."
  },
  {
    topic: "assignments",
    information: "Late submissions carry a penalty of 10% per day."
  },
  {
    topic: "scholarship",
    information:
      "Students with a CGPA above 9 are eligible to apply for a merit scholarship."
  }
];

const TOPIC_ALIASES = {
  exam: "examination",
  exams: "examination",
  examinations: "examination",
  fee: "fees",
  tuition: "fees",
  assignment: "assignments",
  scholarships: "scholarship"
};

/**
 * Looks up internal university policy information by topic.
 * Normalizes case and surrounding whitespace, and supports common singular/plural aliases.
 *
 * @param {string} rawTopic
 * @returns {{ found: boolean, topic: string, information: string }}
 */
export function lookupUniversityInformation(rawTopic) {
  if (typeof rawTopic !== "string" || rawTopic.trim().length === 0) {
    return {
      found: false,
      topic: "",
      information: "Information unavailable: topic must be a non-empty string."
    };
  }

  const normalized = rawTopic.trim().toLowerCase();
  const canonicalTopic = TOPIC_ALIASES[normalized] ?? normalized;

  const entry = universityInformation.find(
    (item) => item.topic.toLowerCase() === canonicalTopic
  );

  if (!entry) {
    return {
      found: false,
      topic: normalized,
      information: `Information unavailable: no university policy found for topic '${normalized}'.`
    };
  }

  return {
    found: true,
    topic: entry.topic,
    information: entry.information
  };
}
