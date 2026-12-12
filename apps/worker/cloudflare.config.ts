import { defineConfig } from "cf/config";
export default defineConfig({
  worker: {
    name: "crema-dashboard",
    compatibilityDate: "2026-12-01",
    compatibilityFlags: ["nodejs_compat"],
    entrypoint: "./src/server.ts",
  },
});
