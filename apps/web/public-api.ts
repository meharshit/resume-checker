import { gradeWithOptionalLlm } from "@tw-resume-grader/grader";
import type { GradeRequest } from "@tw-resume-grader/grader";

export async function handleGradePost(body: GradeRequest): Promise<{
  status: number;
  body: unknown;
}> {
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) {
    return { status: 400, body: { error: "Missing resume text." } };
  }
  if (text.length > 80_000) {
    return {
      status: 413,
      body: { error: "Resume text is too large. Trim to under ~80k characters." },
    };
  }

  try {
    const result = await gradeWithOptionalLlm({
      text,
      role: body.role,
      company: body.company,
      salary: body.salary,
      currency: body.currency,
      country: body.country,
      industry: body.industry,
      jobDescription: body.jobDescription,
      skipLlm: Boolean(body.skipLlm),
    });
    return { status: 200, body: result };
  } catch (error) {
    return {
      status: 422,
      body: {
        error: error instanceof Error ? error.message : "Grading failed",
      },
    };
  }
}
