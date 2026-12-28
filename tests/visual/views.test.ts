// The image of each view of the manual tests is the same as its reference
// (references/). After a wanted change: npm run test:visual:update, then look at
// the new images.

import { all } from "../component/harness";
import { views } from "../views";
import { showView } from "./page";

it.each(views)("$name", async (view) => {
  const root = await showView(view);
  expect(all(root, "flex-slider-card")).toHaveLength(view.cards.length);
  await expect(root).toMatchScreenshot(view.name.replace(/\.yml$/, ""));
});
