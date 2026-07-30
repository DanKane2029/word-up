import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Most of the suite is pure logic and runs fastest without a DOM. The
    // component tests opt into jsdom individually with a
    // `@vitest-environment jsdom` docblock.
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
  },
  esbuild: {
    // Use the automatic JSX runtime, matching how Next compiles the app. The
    // default classic transform expects `React` to be in scope.
    jsx: "automatic",
  },
  resolve: {
    // Mirrors the `@/*` path alias from tsconfig.json.
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
});
