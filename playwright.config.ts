import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "*.spec.ts",
  workers: 1,
  use: { baseURL: "http://127.0.0.1:5194", channel: "chrome" },
  webServer: {
    command: "pnpm preview --host 127.0.0.1 --port 5194 --strictPort",
    url: "http://127.0.0.1:5194",
  },
});
