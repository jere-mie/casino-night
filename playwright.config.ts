import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  timeout: 90000,
  fullyParallel: true,
  workers: 3,
  use: { baseURL: "http://localhost:4173/casino-night/" },
  webServer: {
    command: "npm run preview",
    url: "http://localhost:4173/casino-night/",
    reuseExistingServer: true,
  },
});
