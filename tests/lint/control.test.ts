// The control test of the lint: a file with mistakes made on purpose. It passes
// only if each tool detects its own, for the right reason.

import { run } from "./run";

const file = "tests/lint/mistakes.ts";

it.concurrent.each<[string, string, string[], RegExp]>([
  [
    "ESLint detects an unused variable",
    "eslint",
    ["--no-ignore", file],
    /'unused' is assigned a value but never used/,
  ],
  [
    "Prettier detects a bad format",
    "prettier",
    ["--check", "--ignore-path=", file],
    /\[warn\] tests\/lint\/mistakes\.ts/,
  ],
  [
    "TypeScript detects a wrong type",
    "tsc",
    ["--noEmit", "--strict", "--ignoreConfig", file],
    /Type 'string' is not assignable to type 'number'/,
  ],
])("%s", async (_name, tool, args, reason) => {
  const { passed, output } = await run("npx", "--no-install", tool, ...args);
  expect(output).toMatch(reason);
  expect(passed).toBe(false);
});
