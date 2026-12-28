// The real mouse of the browser, for the component tests. This file runs in
// Node (vitest.config.mts); the tests call `commands.mouse`.

import type { BrowserCommand } from "vitest/node";
import type {} from "@vitest/browser-playwright";

export type MouseAction = "move" | "down" | "up";

/** `x` and `y`, for "move": a point of the page of the test, which is a frame of the page of Vitest. */
export const mouse: BrowserCommand<
  [action: MouseAction, x?: number, y?: number]
> = async ({ page, iframe }, action, x = 0, y = 0) => {
  if (action !== "move") {
    await page.mouse[action]();
    return;
  }
  const frame = iframe.owner();
  const box = await frame.boundingBox();
  if (!box) {
    throw new Error("The page of the test is not visible");
  }
  // Vitest can zoom the frame out, to show it in its interface
  const width = await frame.evaluate(
    (element) => (element as HTMLIFrameElement).clientWidth
  );
  const zoom = box.width / width;
  await page.mouse.move(box.x + x * zoom, box.y + y * zoom, { steps: 4 });
};
