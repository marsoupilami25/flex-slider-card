// The automatic tests of the card (tests/README.md):
// - component: the card in Chromium, used as a user does;
// - unit: the logic, in happy-dom (no browser).

import { playwright } from "@vitest/browser-playwright";
import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.mjs";
import { mouse } from "./tests/component/mouse.mts";

export default mergeConfig(
  viteConfig({ mode: "test", command: "serve" }),
  defineConfig({
    test: {
      globals: true,
      restoreMocks: true,
      // Of both groups together. Report in coverage/ (not versioned).
      coverage: {
        provider: "v8",
        include: ["src/**/*.ts"],
        exclude: ["src/css/**", "src/**/*.d.ts"],
        reporter: ["text", "html"],
      },
      projects: [
        {
          extends: true,
          test: {
            name: "component",
            dir: "tests/component",
            browser: {
              enabled: true,
              headless: true,
              provider: playwright(),
              instances: [{ browser: "chromium" }],
              viewport: { width: 1280, height: 900 },
              screenshotFailures: false,
              commands: { mouse },
            },
          },
        },
        {
          extends: true,
          test: { name: "unit", dir: "tests/unit", environment: "happy-dom" },
        },
      ],
    },
  }),
);
