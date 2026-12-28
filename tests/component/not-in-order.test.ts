// Home Assistant gives values that are not in order (specs/handles, HDL-SYNC-3
// and HDL-PASS-2; specs/display, DISP-WARN).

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
import { FakeHomeAssistant, REF, TEST1, TEST2, TEST3 } from "../fakes";
import { expectCalls } from "./checks";

const ENTITIES = [TEST1, TEST2, TEST3];
const BOTH = ["fixed", "flexible"] as const;

/** A card with one handle for each value, already there when the card opens. */
function mountAt(values: number[], config: Config): Promise<Mounted> {
  const ha = new FakeHomeAssistant();
  values.forEach((value, index) => ha.set(ENTITIES[index], `${value}.0`));
  return mountCard(
    {
      min: 10,
      max: 40,
      valuesbaractive: true,
      bubblesactive: true,
      entities: values.map((_, index) => ({ entity: ENTITIES[index] })),
      ...config,
    },
    { ha }
  );
}

const set = (
  entity: string,
  value: number
): [string, string, Record<string, unknown>] => [
  "input_number.set_value",
  entity,
  { value },
];

describe("the values of Home Assistant (HDL-SYNC-3)", () => {
  it.each(BOTH)(
    "%s: each handle is at the value of its entity",
    async (handlesbehavior) => {
      const { card, ha } = await mountAt([28, 23], { handlesbehavior });
      expect(see.positions(card)).toEqual([28, 23]);
      expect(see.valuesBar(card)).toEqual(["28", "23"]);
      expect(see.bubbles(card)).toEqual(["28", "23"]);
      expect(see.filled(card)).toEqual([[23, 28]]);
      expectCalls(ha);
    }
  );

  it.each(BOTH)(
    "%s: also when an entity changes later",
    async (handlesbehavior) => {
      const { card, ha } = await mountAt([19, 23, 26], { handlesbehavior });
      ha.set(TEST2, "30.0");
      await settle(card);
      await expect.poll(() => see.positions(card)).toEqual([19, 30, 26]);
      expect(see.valuesBar(card)).toEqual(["19", "30", "26"]);
      expectCalls(ha);
    }
  );
});

describe("the first move (HDL-PASS-2)", () => {
  it.each<[string, number[], number, number, number[]]>([
    ["the first handle", [28, 23], 0, 27, [23, 23]],
    ["the last handle", [28, 23], 1, 24, [28, 28]],
    ["the middle handle", [19, 30, 26], 1, 29, [19, 26, 26]],
    ["a handle, up to the lowest one", [19, 30, 26], 0, 28, [26, 30, 26]],
  ])(
    "fixed: %s goes alone to the nearest value in order",
    async (_, values, handle, to, expected) => {
      const { card, ha, notifications } = await mountAt(values, {
        handlesbehavior: "fixed",
      });
      await drag(card, handle, to);
      expect(see.positions(card)).toEqual(expected);
      expectCalls(ha, set(ENTITIES[handle], expected[handle]));
      expect(notifications).toEqual([]);
    }
  );

  it.each<[string, number[], number, number, number[]]>([
    ["the first handle", [28, 23], 0, 27, [27, 27]],
    ["the last handle", [28, 23], 1, 24, [24, 24]],
    ["only the handles on its wrong side", [19, 30, 26], 0, 28, [28, 30, 28]],
  ])(
    "flexible: %s pushes the ones on its wrong side",
    async (_, values, handle, to, expected) => {
      const { card, ha, notifications } = await mountAt(values, {
        handlesbehavior: "flexible",
      });
      await drag(card, handle, to);
      await expect.poll(() => see.positions(card)).toEqual(expected);
      expect(see.valuesBar(card)).toEqual(expected.map(String));
      expect(ha.calls).toHaveLength(2);
      expect(notifications).toEqual([]);
    }
  );

  it.each(BOTH)(
    "%s: the handles that are not concerned do not change",
    async (handlesbehavior) => {
      const { card, ha } = await mountAt([19, 30, 26], { handlesbehavior });
      await drag(card, 0, 21);
      expect(see.positions(card)).toEqual([21, 30, 26]);
      expectCalls(ha, set(TEST1, 21));
    }
  );
});

describe("the warning (DISP-WARN)", () => {
  const WARNING = "rgb(255, 166, 0)";

  beforeEach(() => {
    const { style } = document.documentElement;
    style.setProperty("--warning-color", WARNING);
    style.setProperty("--card-background-color", "rgb(255, 255, 255)");
    style.setProperty("--primary-color", "rgb(0, 154, 199)");
  });
  afterEach(() => {
    document.documentElement.removeAttribute("style");
  });

  /** What has the warning color: handles, bubbles, values, and filled parts. */
  const warned = (card: Element) => {
    const isWarned = (property: "borderTopColor" | "color") => (e: Element) =>
      getComputedStyle(e)[property] === WARNING;
    // More red than blue: the color is mixed with the background
    const isOrange = (part: Element) => {
      const [red, , blue] = getComputedStyle(part)
        .backgroundColor.match(/[\d.]+/g)!
        .map(Number);
      return red > blue;
    };
    return {
      handles: see.handles(card).map(isWarned("borderTopColor")),
      bubbles: all(card, ".noUi-tooltip").map(isWarned("borderTopColor")),
      values: all(card, ".valuesbar > span > span").map(isWarned("color")),
      filled: all(card, ".noUi-connect").map(isOrange),
    };
  };
  const same = (handles: boolean[], filled: boolean[]) => ({
    handles,
    bubbles: handles,
    values: handles,
    filled,
  });

  it.each<[number[], boolean[], boolean[]]>([
    [
      [19, 23, 26],
      [false, false, false],
      [false, false],
    ],
    [
      [23, 23, 26],
      [false, false, false],
      [false, false],
    ],
    [
      [19, 30, 26],
      [false, true, true],
      [false, true],
    ],
    [
      [30, 19, 26],
      [true, true, true],
      [true, true],
    ],
    [[28, 23], [true, true], [true]],
  ])("%s", async (values, handles, filled) => {
    for (const handlesbehavior of BOTH) {
      const { card } = await mountAt(values, { handlesbehavior });
      expect(warned(card)).toEqual(same(handles, filled));
    }
  });

  it("is only for the handles that may not pass each other", async () => {
    const { card } = await mountAt([28, 23], {
      handlesbehavior: "unconstrained",
    });
    expect(warned(card)).toEqual(same([false, false], [false]));
  });

  it("comes and goes with the values", async () => {
    const { card, ha } = await mountAt([19, 23], {});
    ha.set(TEST1, "28.0");
    await settle(card);
    expect(warned(card)).toEqual(same([true, true], [true]));
    ha.set(TEST2, "30.0");
    await settle(card);
    expect(warned(card)).toEqual(same([false, false], [false]));
  });

  it("goes as soon as a move puts the handles in order", async () => {
    const { card } = await mountAt([28, 23], {});
    await grab(card, 0);
    await moveTo(card, 20);
    expect(warned(card)).toMatchObject({
      handles: [false, false],
      filled: [false],
      values: [false, false],
    });
    await release(card);
    expect(warned(card)).toEqual(same([false, false], [false]));
  });

  it.each<[number, number, string[]]>([
    [0, 30, ["30", "30", "30"]],
    [2, 15, ["15", "15", "15"]],
  ])(
    "is not shown while the handle %i pushes the others, whose values follow",
    async (handle, to, values) => {
      const { card } = await mountAt([19, 23, 26], {
        handlesbehavior: "flexible",
      });
      await grab(card, handle);
      await moveTo(card, to);
      expect(see.valuesBar(card)).toEqual(values);
      expect(see.bubbles(card)).toEqual(values);
      expect(warned(card)).toMatchObject({
        handles: [false, false, false],
        values: [false, false, false],
      });
      await release(card);
    }
  );

  it("finds the right filled part when the first ones are not filled", async () => {
    const { card } = await mountAt([19, 30, 26], {
      entities: [
        { entity: TEST1, connectprevious: true },
        { entity: TEST2, connectprevious: false },
        { entity: TEST3, connectprevious: true },
      ],
      connectend: true,
      referenceactive: true,
      reference: { entity: REF },
    });
    expect(warned(card).filled).toEqual([false, true, false]);
  });

  it("is not shown on an inactive card", async () => {
    const { card } = await mountAt([28, 23], {
      adaptivestateactive: true,
      adaptivestate: {
        conditions: [{ condition: "numeric_state", entity: REF, above: 90 }],
      },
    });
    const { handles, bubbles, values } = warned(card);
    expect([...handles, ...bubbles, ...values]).not.toContain(true);
  });
});
