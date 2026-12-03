import { readFile } from "node:fs/promises";
import { gradeHeuristic } from "./heuristic.js";

async function main(): Promise<void> {
  const file = process.argv[2];
  if (!file) {
    console.error("Usage: npm run grade -- <resume.txt>");
    process.exit(1);
  }
  const text = await readFile(file, "utf8");
  const result = gradeHeuristic({
    text,
    role: process.argv[3] ?? "technical-writer",
    company: process.argv[4],
    salary: process.argv[5],
    industry: process.argv[6],
  });
  console.log(JSON.stringify(result, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
