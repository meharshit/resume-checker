import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import { gradeApiPlugin } from "./vite.grade-plugin.js";

const webDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(webDir, "../..");

export default defineConfig(({ mode }) => {
  // Load repo-root .env into process.env for the /api/grade plugin.
  const rootEnv = loadEnv(mode, repoRoot, "");
  for (const [key, value] of Object.entries(rootEnv)) {
    if (process.env[key] === undefined) process.env[key] = value;
  }

  return {
    root: ".",
    base: "/",
    plugins: [gradeApiPlugin()],
    server: {
      port: 5174,
    },
    build: {
      outDir: "dist",
      emptyOutDir: true,
    },
    optimizeDeps: {
      exclude: ["pdfjs-dist"],
    },
  };
});
