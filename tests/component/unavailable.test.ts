// An entity that Home Assistant says unavailable (specs/handles, HDL-MISS).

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
} from "./harness";
import {
  COVER,
  FakeHomeAssistant,
  REF,
  TEST1,
  TEST2,
  TEST3,
  TIME_MAX,
  TIME_MIN,
} from "../fakes";
import { expectCalls } from "./checks";

const two: Config = {
  min: 10,
  max: 40,
  entities: [{ entity: TEST1, text: "Min" }, { entity: TEST2 }],
  valuesbaractive: true,
  valuesbar: { showtext: true, unit: "°C", digits: "manual", nbdigits: 1 },
  bubblesactive: true,
};

const three: Config = {
  ...two,
  entities: [{ entity: TEST1 }, { entity: TEST2 }, { entity: TEST3 }],
};

/** Home Assistant when the entity was never seen available by the card. */
function without(entity: string): FakeHomeAssistant {
  const ha = new FakeHomeAssistant();
  ha.set(entity, "unavailable", {});
  return ha;
}

describe("the value (HDL-MISS-2)", () => {
  it("is N/A, without unit, and comes back with the entity", async () => {
    const { card, ha } = await mountCard(two);
    expect(see.valuesBar(card)).toEqual(["Min: 19.0°C", "23.0°C"]);

    ha.set(TEST1, "unavailable", {});
    await settle(card);
    expect(see.valuesBar(card)).toEqual(["Min: N/A", "23.0°C"]);
    expect(see.bubbles(card)).toEqual(["N/A", "23"]);

    // The same value as before
    ha.set(TEST1, "19.0");
    await settle(card);
    expect(see.valuesBar(card)).toEqual(["Min: 19.0°C", "23.0°C"]);
    expect(see.bubbles(card)).toEqual(["19", "23"]);
  });

  it.each<[string, string, Config]>([
    ["number", TEST1, { entities: [{ entity: TEST1 }] }],
    [
      "time",
      TIME_MIN,
      { entities: [{ entity: TIME_MIN }, { entity: TIME_MAX }] },
    ],
    ["cover", COVER, { entities: [{ entity: COVER }] }],
  ])(
    "is N/A for a %s that is unavailable from the start",
    async (_, entity, config) => {
      const { card } = await mountCard(
        { ...config, valuesbaractive: true, bubblesactive: true },
        { ha: without(entity) }
      );
      expect(see.message(card)).toBeUndefined();
      expect(see.valuesBar(card)[0]).toBe("N/A");
      expect(see.bubbles(card)[0]).toBe("N/A");
    }
  );

  it("is N/A for the reference, in its bubble and in the values bar", async () => {
    const { card, ha } = await mountCard({
      ...two,
      valuesbaractive: false,
      referenceactive: true,
      reference: {
        entity: REF,
        text: "Room",
        unit: "°C",
        bubble: true,
        valuesbar: true,
      },
    });
    ha.set(REF, "unavailable", {});
    await settle(card);
    expect(see.referenceBubble(card)).toBe("Room: N/A");
    expect(see.valuesBar(card)).toEqual(["Room: N/A"]);
    await drag(card, 0, 21);
    expectCalls(ha, ["input_number.set_value", TEST1, { value: 21 }]);
  });
});

describe("the handle (HDL-MISS-2, HDL-MISS-4)", () => {
  it("is locked at the last value, until the entity comes back", async () => {
    const { card, ha } = await mountCard(two);
    ha.set(TEST1, "unavailable", {});
    await settle(card);
    await drag(card, 0, 21);
    expect(see.positions(card)).toEqual([19, 23]);
    expectCalls(ha);

    ha.set(TEST1, "15.0");
    await settle(card);
    await drag(card, 0, 21);
    expectCalls(ha, ["input_number.set_value", TEST1, { value: 21 }]);
  });

  it("goes back when the entity becomes unavailable during its move", async () => {
    const { card, ha } = await mountCard(two);
    await grab(card, 0);
    await moveTo(card, 21);
    ha.set(TEST1, "unavailable", {});
    await settle(card);
    await release(card);
    expectCalls(ha);
    await expect.poll(() => see.positions(card)).toEqual([19, 23]);
    expect(see.valuesBar(card)).toEqual(["Min: N/A", "23.0°C"]);
  });

  it("is locked when the entity becomes unavailable during the move of another one", async () => {
    const { card, ha } = await mountCard(two);
    await grab(card, 1);
    await moveTo(card, 30);
    ha.set(TEST1, "unavailable", {});
    await settle(card);
    await release(card);
    expectCalls(ha, ["input_number.set_value", TEST2, { value: 30 }]);
    await drag(card, 0, 21);
    expect(ha.calls).toHaveLength(1);
  });
});

describe("the other handles", () => {
  it.each(["fixed", "flexible", "unconstrained"] as const)(
    "%s: they still move, and only their entity changes (HDL-MISS-3)",
    async (handlesbehavior) => {
      const { card, ha } = await mountCard({ ...three, handlesbehavior });
      ha.set(TEST2, "unavailable", {});
      await settle(card);
      await drag(card, 0, 12);
      await drag(card, 2, 30);
      expectCalls(
        ha,
        ["input_number.set_value", TEST1, { value: 12 }],
        ["input_number.set_value", TEST3, { value: 30 }]
      );
    }
  );

  it.each(["fixed", "flexible"] as const)(
    "%s: they stop at the last value (HDL-MISS-4)",
    async (handlesbehavior) => {
      const { card, ha } = await mountCard({ ...three, handlesbehavior });
      ha.set(TEST2, "unavailable", {});
      await settle(card);
      await drag(card, 0, 30);
      await drag(card, 2, 15);
      expect(see.positions(card)).toEqual([23, 23, 23]);
      expectCalls(
        ha,
        ["input_number.set_value", TEST1, { value: 23 }],
        ["input_number.set_value", TEST3, { value: 23 }]
      );
    }
  );

  it("flexible: a handle pushes the next one, up to the unavailable one", async () => {
    const { card, ha } = await mountCard({
      ...three,
      handlesbehavior: "flexible",
    });
    ha.set(TEST3, "unavailable", {});
    await settle(card);
    await drag(card, 0, 35);
    expect(see.positions(card)).toEqual([26, 26, 26]);
    expectCalls(
      ha,
      ["input_number.set_value", TEST2, { value: 26 }],
      ["input_number.set_value", TEST1, { value: 26 }]
    );
  });

  it.each(["fixed", "flexible", "unconstrained"] as const)(
    "%s: they pass an entity that was never available (HDL-MISS-5)",
    async (handlesbehavior) => {
      const { card, ha } = await mountCard(
        { ...three, handlesbehavior },
        { ha: without(TEST2) }
      );
      expect(see.positions(card)).toEqual([19, 10, 26]);
      await drag(card, 0, 24);
      expect(see.positions(card)).toEqual([24, 10, 26]);
      expectCalls(ha, ["input_number.set_value", TEST1, { value: 24 }]);
    }
  );
});

describe("the warning color (HDL-MISS-6)", () => {
  const WARNING = "rgb(255, 166, 0)";

  /** The colors of each handle, of its bubble and of its value in the values bar. */
  const warned = (card: Element): boolean[][] => {
    const compact = all(card, ".slider.compact").length > 0;
    const handles = see.handles(card).map((handle) => {
      const style = getComputedStyle(handle);
      return compact ? style.backgroundColor : style.borderTopColor;
    });
    const bubbles = all(card, ".noUi-tooltip").map(
      (bubble) => getComputedStyle(bubble).borderTopColor
    );
    const values = all(card, ".valuesbar > span > span").map(
      (value) => getComputedStyle(value).color
    );
    return [handles, bubbles, values].map((colors) =>
      colors.map((color) => color === WARNING)
    );
  };

  beforeEach(() => {
    document.documentElement.style.setProperty("--warning-color", WARNING);
  });
  afterEach(() => {
    document.documentElement.style.removeProperty("--warning-color");
  });

  it.each(["std", "compact"] as const)(
    "%s: is only on the unavailable entity, until it comes back",
    async (format) => {
      const { card, ha } = await mountCard({ ...two, format });
      const none = [
        [false, false],
        [false, false],
        [false, false],
      ];
      expect(warned(card)).toEqual(none);

      ha.set(TEST1, "unavailable", {});
      await settle(card);
      expect(warned(card)).toEqual([
        [true, false],
        [true, false],
        [true, false],
      ]);

      ha.set(TEST1, "19.0");
      await settle(card);
      expect(warned(card)).toEqual(none);
    }
  );

  it("is not shown on an inactive card", async () => {
    const { card } = await mountCard(
      {
        ...two,
        adaptivestateactive: true,
        adaptivestate: {
          conditions: [{ condition: "numeric_state", entity: REF, above: 90 }],
        },
      },
      { ha: without(TEST2) }
    );
    expect(see.led(card)).toBe("off");
    expect(warned(card).flat()).not.toContain(true);
  });

  it("is there from the start", async () => {
    const { card } = await mountCard(two, { ha: without(TEST2) });
    expect(warned(card)[0]).toEqual([false, true]);
  });
});
