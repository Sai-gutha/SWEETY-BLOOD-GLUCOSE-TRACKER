import { defineConfig } from "vitest/config";
export default defineConfig({
  esbuild: { jsx: "automatic" },
  test: { include: ["server/tests/**/*.test.js", "client/src/**/*.test.jsx"] },
});
