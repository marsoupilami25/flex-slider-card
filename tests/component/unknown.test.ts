// An entity that has no value yet, in the state `unknown` (specs/handles,
// HDL-MISS-7 and HDL-MISS-8).

import {
  all,
  drag,
  grab,
  mountCard,
  moveTo,
  release,
  see,
  settle,
  type Config,
  type Mounted,
} from "./harness";
import { COVER, FakeHomeAssistant, TEST1, TEST2, TEST3 } from "../fakes";
import { expectCalls } from "./checks";

const BOTH = ["fixed", "flexible"] as const;
const ALL = [...BOTH, "unconstrained"] as const;

const three: Config = {
  min: 10,
  max: 40,
  entities: [{ entity: TEST1 }, { entity: TEST2 }, { entity: TEST3 }],
  valuesbaractive: true,
  bubblesactive: true,
};

const set = (
  entity: string,
  value: number
): [string, string, Record<string, unknown>] => [
  "input_number.set_value",
  entity,
  { value },
];

/** Handles at 19, 23 and 26, but `entity` never had a value. */
function never(entity: string, config: Config = {}): Promise<Mounted> {
  const ha = new FakeHomeAssistant();
  ha.set(entity, "unknown");
  return mountCard({ ...three, ...config }, { ha });
}

/** The same, but `entity` had a value before. */
async function lost(entity: string, config: Config = {}): Promise<Mounted> {
  const mounted = await mountCard({ ...three, ...config });
  mounted.ha.set(entity, "unknown");
  await settle(mounted.card);
  return mounted;
}

const warned = (card: Element): boolean[] =>
  see
    .handles(card)
    .map((handle) => handle.closest(".noUi-origin.warning") !== null);
const warnedValues = (card: Element): boolean[] =>
  all(card, ".valuesbar > span > span").map((value) =>
    value.classList.contains("warning")
  );

describe("the value (HDL-MISS-7)", () => {
  it("is N/A in the warning color, at the start of the slider", async () => {
    const { card } = await never(TEST2);
    expect(see.valuesBar(card)).toEqual(["19", "N/A", "26"]);
    expect(see.bubbles(card)).toEqual(["19", "N/A", "26"]);
    expect(see.positions(card)).toEqual([19, 10, 26]);
    expect(warned(card)).toEqual([false, true, false]);
    expect(warnedValues(card)).toEqual([false, true, false]);
  });

  it("is N/A at the last value, until the next one", async () => {
    const { card, ha } = await lost(TEST2);
    expect(see.valuesBar(card)).toEqual(["19", "N/A", "26"]);
    expect(see.bubbles(card)).toEqual(["19", "N/A", "26"]);
    expect(see.positions(card)).toEqual([19, 23, 26]);
    ha.set(TEST2, "unavailable");
    await settle(card);
    await drag(card, 1, 25);
    expectCalls(ha);
    ha.set(TEST2, "unknown");
    await settle(card);
    await drag(card, 1, 25);
    expectCalls(ha, set(TEST2, 25));
    expect(see.valuesBar(card)).toEqual(["19", "25", "26"]);
    expect(warned(card)).toEqual([false, false, false]);
  });

  it("is N/A for a cover without position", async () => {
    const ha = new FakeHomeAssistant();
    ha.set(COVER, "unknown", { current_position: undefined });
    const { card } = await mountCard(
      { entities: [{ entity: COVER }], valuesbaractive: true },
      { ha }
    );
    expect(see.message(card)).toBeUndefined();
    expect(see.valuesBar(card)).toEqual(["N/A"]);
    await drag(card, 0, 50);
    expect(ha.calls).toHaveLength(1);
  });
});

describe("the other handles (HDL-MISS-7)", () => {
  it.each(ALL)("%s: only their entity changes", async (handlesbehavior) => {
    for (const mount of [never, lost]) {
      const { card, ha, notifications } = await mount(TEST2, {
        handlesbehavior,
      });
      await drag(card, 0, 21);
      expectCalls(ha, set(TEST1, 21));
      expect(notifications).toEqual([]);
    }
  });

  it.each(BOTH)("%s: they stop at the last value", async (handlesbehavior) => {
    const { card, ha } = await lost(TEST2, { handlesbehavior });
    await drag(card, 0, 30);
    expectCalls(ha, set(TEST1, 23));
  });
});

describe("the first value (HDL-MISS-8)", () => {
  it.each(BOTH)(
    "%s: it goes through the places that are not in order",
    async (handlesbehavior) => {
      const { card, ha, notifications } = await never(TEST2, {
        handlesbehavior,
      });
      await grab(card, 1);
      expect(see.valuesBar(card)).toEqual(["19", "N/A", "26"]);

      await moveTo(card, 15);
      expect(see.positions(card)).toEqual([19, 15, 26]);
      expect(see.valuesBar(card)).toEqual(["19", "15", "26"]);
      expect(see.bubbles(card)).toEqual(["19", "15", "26"]);
      expect(warned(card)).toEqual([false, true, false]);
      expect(warnedValues(card)).toEqual([false, true, false]);

      await moveTo(card, 22);
      expect(see.positions(card)).toEqual([19, 22, 26]);
      expect(warned(card)).toEqual([false, false, false]);
      expect(warnedValues(card)).toEqual([false, false, false]);

      await release(card);
      expectCalls(ha, set(TEST2, 22));
      expect(see.valuesBar(card)).toEqual(["19", "22", "26"]);
      expect(notifications).toEqual([]);
    }
  );

  it.each(BOTH)(
    "%s: released before, it goes back to the start",
    async (handlesbehavior) => {
      const { card, ha, notifications } = await never(TEST2, {
        handlesbehavior,
      });
      await drag(card, 1, 15);
      await expect.poll(() => see.positions(card)).toEqual([19, 10, 26]);
      expect(see.valuesBar(card)).toEqual(["19", "N/A", "26"]);
      expect(see.bubbles(card)).toEqual(["19", "N/A", "26"]);
      expect(warned(card)).toEqual([false, true, false]);
      expectCalls(ha);
      expect(notifications).toEqual([]);
    }
  );

  it("fixed: it then stops at the next handle, and at the previous one", async () => {
    const { card, ha } = await never(TEST2, { handlesbehavior: "fixed" });
    await grab(card, 1);
    await moveTo(card, 30);
    expect(see.positions(card)).toEqual([19, 26, 26]);
    await moveTo(card, 15);
    expect(see.positions(card)).toEqual([19, 19, 26]);
    await release(card);
    expectCalls(ha, set(TEST2, 19));
  });

  it("flexible: it then pushes the next handle", async () => {
    const { card, ha } = await never(TEST2, { handlesbehavior: "flexible" });
    await drag(card, 1, 30);
    expect(see.positions(card)).toEqual([19, 30, 30]);
    expectCalls(ha, set(TEST3, 30), set(TEST2, 30));
  });

  it("unconstrained: it can stay anywhere", async () => {
    const { card, ha } = await never(TEST2, {
      handlesbehavior: "unconstrained",
    });
    await drag(card, 1, 15);
    expectCalls(ha, set(TEST2, 15));
  });

  it("is not given by a press without a move", async () => {
    const { card, ha } = await never(TEST1);
    await grab(card, 0);
    await release(card);
    expectCalls(ha);
    expect(see.valuesBar(card)).toEqual(["N/A", "23", "26"]);
  });

  it.each(BOTH)(
    "%s: with the keyboard, it goes to the first place in order",
    async (handlesbehavior) => {
      const { card, ha } = await never(TEST2, { handlesbehavior });
      see
        .handles(card)[1]
        .dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })
        );
      await settle(card);
      expectCalls(ha, set(TEST2, 19));
    }
  );
});
