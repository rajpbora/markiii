import { defineConfig } from "vitest/config";

// Pure-function tests for the deterministic core (router / DAG / state machine).
// Relative imports only — no path-alias resolution needed.
export default defineConfig({
  test: {
    environment: "node",
    include: ["lib/**/*.test.ts"],
  },
});
