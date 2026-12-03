import {
  checkRateLimit,
  clientKeyFromHeaders,
} from "../apps/web/rate-limit.js";
import { handleGradePost } from "../apps/web/public-api.js";

type GradeHttpRequest = {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
};

type GradeHttpResponse = {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => { json: (body: unknown) => void };
};

export default async function handler(
  req: GradeHttpRequest,
  res: GradeHttpResponse,
): Promise<void> {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  const clientKey = clientKeyFromHeaders(req.headers, "unknown");
  const limit = checkRateLimit(clientKey);
  res.setHeader("X-RateLimit-Limit", String(limit.limit));
  res.setHeader("X-RateLimit-Remaining", String(limit.remaining));

  if (!limit.allowed) {
    res.setHeader("Retry-After", String(limit.retryAfterSec));
    res.status(429).json({
      error: limit.reason,
      retryAfterSec: limit.retryAfterSec,
    });
    return;
  }

  try {
    const body =
      typeof req.body === "string"
        ? JSON.parse(req.body || "{}")
        : ((req.body ?? {}) as Record<string, unknown>);

    const result = await handleGradePost({
      text: typeof body.text === "string" ? body.text : "",
      role: typeof body.role === "string" ? body.role : undefined,
      company: typeof body.company === "string" ? body.company : undefined,
      salary: typeof body.salary === "string" ? body.salary : undefined,
      currency: typeof body.currency === "string" ? body.currency : undefined,
      country: typeof body.country === "string" ? body.country : undefined,
      industry: typeof body.industry === "string" ? body.industry : undefined,
      jobDescription:
        typeof body.jobDescription === "string" ? body.jobDescription : undefined,
    });
    res.status(result.status).json(result.body);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : "Grade failed",
    });
  }
}
