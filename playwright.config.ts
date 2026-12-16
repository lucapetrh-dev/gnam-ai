import { defineConfig } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
export default defineConfig({
  testDir: "tests/browser",
  testMatch: "**/*.browser.ts",
  webServer: {
    command: "npm run dev -- -p 3282",
    url: "http://127.0.0.1:3282",
    env: { DIARY_DIR: mkdtempSync(tmpdir() + "/gnam-browser-") },
  },
  use: {
    baseURL: "http://127.0.0.1:3282",
    viewport: { width: 390, height: 844 },
  },
});
