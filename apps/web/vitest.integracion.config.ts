import { existsSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "vitest/config";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    include: ["pruebas/integracion/**/*.test.ts"],
    testTimeout: 15_000,
    hookTimeout: 40_000,
    // Un archivo a la vez: comparten la misma base.
    fileParallelism: false,
  },
});
