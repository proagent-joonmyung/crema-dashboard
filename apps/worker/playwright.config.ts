import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/*.spec.ts",
  webServer: {
    command: "pnpm exec vite dev --port 5196 --strictPort",
    url: "http://localhost:5196/health",
    reuseExistingServer: true,
  },
  use: {
    baseURL: "http://localhost:5196",
    viewport: { width: 1448, height: 1250 },
  },
});
