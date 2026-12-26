// The automatic tests of the card (tests/README.md):
// - component: the card in Chromium, used as a user does;
// - unit: the logic, in happy-dom (no browser);
// - lint: ESLint, Prettier and the types, with the commands of package.json;
// - visual: images of the views, in the Chromium of a Docker image.

import { resolve } from "node:path";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.mjs";
import { mouse } from "./tests/component/mouse.mts";
import { PORT } from "./tests/visual/browser.mts";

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
        {
          extends: true,
          test: {
            name: "lint",
            dir: "tests/lint",
            environment: "node",
            testTimeout: 60_000,
          },
        },
        {
          extends: true,
          test: {
            name: "visual",
            dir: "tests/visual",
            globalSetup: "tests/visual/browser.mts",
            browser: {
              enabled: true,
              headless: true,
              provider: playwright({
                connectOptions: {
                  wsEndpoint: `ws://127.0.0.1:${PORT}/`,
                  // The browser of the container reaches the test server of this computer
                  exposeNetwork: "<loopback>",
                },
              }),
              instances: [{ browser: "chromium" }],
              screenshotFailures: false,
              commands: { mouse },
              expect: {
                toMatchScreenshot: {
                  // Always the same browser: a small change of color is a difference too
                  comparatorName: "pixelmatch",
                  comparatorOptions: {
                    threshold: 0.02,
                    allowedMismatchedPixels: 0,
                  },
                  resolveScreenshotPath: ({ arg, ext, root }) =>
                    resolve(root, "tests/visual/references", `${arg}${ext}`),
                  resolveDiffPath: ({ arg, ext, root }) =>
                    resolve(root, "tests/visual/differences", `${arg}${ext}`),
                },
              },
            },
          },
        },
      ],
    },
  })
);
