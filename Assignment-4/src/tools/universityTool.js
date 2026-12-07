import { tool } from "langchain";
import { z } from "zod";
import { lookupUniversityInformation } from "../data/universityInfo.js";

export const getUniversityInformationTool = tool(
  async ({ topic }) => {
    console.log(`[Tool] get_university_information executed for topic="${topic}"`);
    const result = lookupUniversityInformation(topic);
    return result.information;
  },
  {
    name: "get_university_information",
    description:
      "Retrieves official internal university policy information for a given topic. Available topics include attendance, examination, fees, library, assignments, and scholarship.",
    schema: z.object({
      topic: z
        .string()
        .trim()
        .min(1, "Topic must be a non-empty string.")
        .describe(
          "The university policy topic to look up (for example: attendance, examination, fees, library, assignments, or scholarship)."
        )
    })
  }
);
