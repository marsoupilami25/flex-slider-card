// ESLint, Prettier and the types, with the same commands as in a terminal. To
// correct what can be: npm run format.

import { run } from "./run";

it.concurrent.each([
  ["ESLint", "lint:eslint"],
  ["Prettier", "lint:prettier"],
  ["types", "typecheck"],
])("%s", async (_name, script) => {
  const { passed, output } = await run("npm", "run", "--silent", script);
  if (!passed) {
    throw new Error(output);
  }
});
