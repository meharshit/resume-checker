import type { Plugin } from "vite";
import { checkRateLimit, clientKeyFromHeaders } from "./rate-limit.js";
import { handleGradePost } from "./public-api.js";

export function gradeApiPlugin(): Plugin {
  return {
    name: "tw-resume-grade-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (req.url?.split("?")[0] !== "/api/grade") {
          next();
          return;
        }
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: "Method not allowed" }));
          return;
        }

        const chunks: Buffer[] = [];
        for await (const chunk of req) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
        const raw = Buffer.concat(chunks).toString("utf8");

        const headers: Record<string, string | string[] | undefined> = {};
        for (const [key, value] of Object.entries(req.headers)) {
          headers[key] = value;
        }
        const clientKey = clientKeyFromHeaders(headers, req.socket.remoteAddress ?? "local");
        const limit = checkRateLimit(clientKey);
        res.setHeader("X-RateLimit-Limit", String(limit.limit));
        res.setHeader("X-RateLimit-Remaining", String(limit.remaining));
        if (!limit.allowed) {
          res.statusCode = 429;
          res.setHeader("Retry-After", String(limit.retryAfterSec));
          res.setHeader("Content-Type", "application/json");
          res.end(
            JSON.stringify({
              error: limit.reason,
              retryAfterSec: limit.retryAfterSec,
            }),
          );
          return;
        }

        try {
          const body = JSON.parse(raw || "{}");
          const result = await handleGradePost(body);
          res.statusCode = result.status;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify(result.body));
        } catch (error) {
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(
            JSON.stringify({
              error: error instanceof Error ? error.message : "Grade failed",
            }),
          );
        }
      });
    },
  };
}
