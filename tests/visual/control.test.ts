// The control test of the images: a card moved by 3 pixels, and another one with
// a changed color, on purpose. It passes only if the comparison detects them.

import { server } from "vitest/browser";
import { createCard } from "../component/harness";
import { TEST1, TEST2 } from "../fakes";
import { show } from "./page";

const card = (): HTMLElement =>
  createCard(
    {
      name: "Control",
      min: 10,
      max: 40,
      entities: [{ entity: TEST1 }, { entity: TEST2 }],
      valuesbaractive: true,
    },
    { width: 300 }
  ).root;

// With --update, a wrong image would replace the reference
const updating = server.config.snapshotOptions.updateSnapshot === "all";

it("accepts the card without mistake", async () => {
  await expect(await show([card()])).toMatchScreenshot("control");
});

it.skipIf(updating).each<[string, (root: HTMLElement) => void]>([
  [
    "a card moved by 3 pixels",
    (root) => {
      (root.firstElementChild as HTMLElement).style.transform =
        "translateX(3px)";
    },
  ],
  [
    "a changed color",
    (root) => {
      root.style.setProperty("--primary-color", "#00b0c7");
    },
  ],
])("detects %s", async (_name, mistake) => {
  const root = await show([card()]);
  mistake(root);
  // The reason counts: there is a reference, of the same size, and pixels differ
  await expect(expect(root).toMatchScreenshot("control")).rejects.toThrow(
    /does not match the stored reference[^]*\d+ pixels .* differ/
  );
});
