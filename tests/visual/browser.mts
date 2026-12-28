// Starts the browser of the visual tests, and stops it if it was not already
// there. This file runs in Node, before the tests.

import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  interface ProvidedContext {
    /** Why the images cannot be compared; empty if they can. */
    noBrowser: string;
  }
}

export const PORT = Number(process.env.VISUAL_BROWSER_PORT ?? 3125);

const script = fileURLToPath(
  new URL("../../scripts/visual-browser.sh", import.meta.url)
);

function isRunning(): boolean {
  const { stdout } = spawnSync("docker", [
    "ps",
    "-q",
    "-f",
    "name=flex-slider-card-visual-browser",
  ]);
  return (stdout?.length ?? 0) > 0;
}

export default async function setup(
  project: TestProject
): Promise<() => unknown> {
  const already = isRunning();
  const start = spawnSync(script, ["start"], {
    stdio: ["ignore", "inherit", "pipe"],
    encoding: "utf8",
  });
  project.provide(
    "noBrowser",
    start.status === 0 ? "" : start.stderr.trim() || String(start.error)
  );
  if (start.status === 0) {
    return () => already || execFileSync(script, ["stop"]);
  }
  // An error here would stop the other groups of tests too. The browser of this
  // computer takes the place: each visual test then fails, and says why (page.ts).
  const local = await chromium.launchServer({
    port: PORT,
    host: "127.0.0.1",
    wsPath: "/",
  });
  return () => local.close();
}
