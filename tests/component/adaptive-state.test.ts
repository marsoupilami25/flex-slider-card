// The card is active or inactive, depending on conditions.

import {
  all,
  drag,
  grab,
  mountCard,
  moveTo,
  one,
  release,
  see,
  settle,
  type Config,
} from "./harness";
import { REF, TEST1, TEST2, TEST3 } from "../fakes";
import { expectCalls } from "./checks";

const above = (value: number) => ({
  condition: "numeric_state" as const,
  entity: REF,
  above: value,
});

function adaptive(options: Config["adaptivestate"]): Config {
  return {
    min: 10,
    max: 40,
    entities: [{ entity: TEST1 }, { entity: TEST2 }],
    valuesbaractive: true,
    adaptivestateactive: true,
    adaptivestate: options,
  };
}

/** Active or not, as the dot, the slider and the values bar show it. */
function active(card: Element): boolean {
  const states = [
    see.led(card) === "on",
    !one(card, "flex-slider-card-slider").hasAttribute("inactive"),
    !one(card, "flex-slider-card-valuesbar").hasAttribute("inactive"),
    all(card, ".adaptive-state-inactive").length === 0,
  ];
  expect(new Set(states).size, "the parts of the card agree").toBe(1);
  return states[0];
}

it("has no dot without adaptive state", async () => {
  const { card } = await mountCard({ entities: [{ entity: TEST1 }] });
  expect(see.led(card)).toBeUndefined();
});

it("is active without condition", async () => {
  const { card } = await mountCard(adaptive({}));
  expect(active(card)).toBe(true);
});

it("follows the entity of the condition, at once", async () => {
  const { card, ha } = await mountCard(adaptive({ conditions: [above(10)] }));
  expect(active(card)).toBe(true);
  ha.set(REF, 5);
  await settle(card);
  expect(active(card)).toBe(false);
  ha.set(REF, 11);
  await settle(card);
  expect(active(card)).toBe(true);
});

it("needs all the conditions", async () => {
  const { card } = await mountCard(
    adaptive({ conditions: [above(10), above(90)] })
  );
  expect(active(card)).toBe(false);
});

it("applies a condition without entity to the first handle", async () => {
  const { card, ha } = await mountCard(
    adaptive({ conditions: [{ condition: "numeric_state", above: 15 }] })
  );
  expect(active(card)).toBe(true);
  ha.set(TEST1, 12);
  await settle(card);
  expect(active(card)).toBe(false);
});

it("locks the handles when inactive", async () => {
  const { card, ha } = await mountCard(adaptive({ conditions: [above(90)] }));
  expect(one(card, "ha-card").getAttribute("aria-disabled")).toBe("true");
  await drag(card, 0, 21);
  expectCalls(ha);
  expect(see.positions(card)).toEqual([19, 23]);
});

it("unlocks them once active", async () => {
  const { card, ha } = await mountCard(adaptive({ conditions: [above(90)] }));
  ha.set(REF, 95);
  await settle(card);
  expect(one(card, "ha-card").getAttribute("aria-disabled")).toBe("false");
  await drag(card, 0, 21);
  expectCalls(ha, ["input_number.set_value", TEST1, { value: 21 }]);
});

it("keeps them free with editablewhenlinkedinactive", async () => {
  const { card, ha } = await mountCard(
    adaptive({ conditions: [above(90)], editablewhenlinkedinactive: true })
  );
  expect(active(card)).toBe(false);
  await drag(card, 0, 21);
  expectCalls(ha, ["input_number.set_value", TEST1, { value: 21 }]);
});

it("still shows the changes of the entities when inactive", async () => {
  const { card, ha } = await mountCard(adaptive({ conditions: [above(90)] }));
  ha.set(TEST1, 12);
  await settle(card);
  expect(see.valuesBar(card)).toEqual(["12", "23"]);
});

it("stops the move of a handle when the card becomes inactive", async () => {
  const { card, ha } = await mountCard(adaptive({ conditions: [above(10)] }));
  await grab(card, 0);
  await moveTo(card, 21);
  expect(see.editing(card)).toEqual(["21"]);
  ha.set(REF, 5);
  await settle(card);
  expect(see.editing(card)).toEqual([]);
  await release(card);
  expectCalls(ha);
  await expect.poll(() => see.positions(card)).toEqual([19, 23]);
});

it("does not depend on the other entities", async () => {
  const { card, ha } = await mountCard(adaptive({ conditions: [above(10)] }));
  ha.set(TEST3, 0);
  await settle(card);
  expect(active(card)).toBe(true);
});

it.each(["std", "compact"] as const)(
  "%s: the title of an inactive card has the disabled color (#76)",
  async (format) => {
    const style = document.documentElement.style;
    style.setProperty("--disabled-text-color", "rgb(189, 189, 189)");
    style.setProperty("--primary-text-color", "rgb(20, 20, 20)");
    const { card, ha } = await mountCard({
      ...adaptive({ conditions: [above(90)] }),
      name: "Title",
      format,
    });
    const color = (): string => getComputedStyle(one(card, ".title")).color;
    expect(color()).toBe("rgb(189, 189, 189)");
    ha.set(REF, 95);
    await settle(card);
    expect(color()).toBe("rgb(20, 20, 20)");
    document.documentElement.removeAttribute("style");
  }
);
