// What the card shows, for each option.

import {
  all,
  center,
  mountCard,
  one,
  REFERENCE_MARK,
  pointAt,
  see,
  settle,
  text,
  type Config,
} from "./harness";
import {
  COVER,
  NUMBER_MAX,
  NUMBER_MIN,
  REF,
  TEST1,
  TEST2,
  TEST3,
  TIME_MAX,
  TIME_MIN,
} from "../fakes";

const two: Config = {
  min: 10,
  max: 40,
  entities: [{ entity: TEST1 }, { entity: TEST2 }],
};

describe("title", () => {
  it("shows the name", async () => {
    const { card } = await mountCard({ ...two, name: "Heating" });
    expect(see.title(card)).toBe("Heating");
  });

  it("has no title without a name", async () => {
    const { card } = await mountCard(two);
    expect(see.title(card)).toBeUndefined();
  });
});

describe("handles", () => {
  it("places each handle at the value of its entity", async () => {
    const { card } = await mountCard({
      ...two,
      entities: [{ entity: TEST1 }, { entity: TEST2 }, { entity: TEST3 }],
    });
    expect(see.positions(card)).toEqual([19, 23, 26]);
  });

  it("accepts one handle", async () => {
    const { card } = await mountCard({ ...two, entities: [{ entity: TEST1 }] });
    expect(see.positions(card)).toEqual([19]);
  });

  it("mixes number and input_number", async () => {
    const { card } = await mountCard({
      ...two,
      entities: [{ entity: TEST1 }, { entity: NUMBER_MAX }],
    });
    expect(see.positions(card)).toEqual([19, 25]);
  });

  it("goes from 0 to 100 by default", async () => {
    const { card } = await mountCard({
      entities: [{ entity: TEST1 }],
      ticksactive: true,
    });
    expect(see.labels(card)).toEqual(["0", "33", "67", "100"]);
  });

  it("stops at the ends of the slider for a value out of the range", async () => {
    const { card } = await mountCard({
      ...two,
      min: 20,
      max: 22,
      valuesbaractive: true,
    });
    expect(see.positions(card)).toEqual([20, 22]);
    expect(see.valuesBar(card)).toEqual(["19", "23"]);
  });

  it("follows the changes of Home Assistant", async () => {
    const { card, ha } = await mountCard({ ...two, valuesbaractive: true });
    ha.set(TEST1, 12);
    await settle(card);
    expect(see.valuesBar(card)).toEqual(["12", "23"]);
    await expect.poll(() => see.positions(card)).toEqual([12, 23]);
  });
});

describe("filled part", () => {
  it("starts at the beginning with one handle", async () => {
    const { card } = await mountCard({ ...two, entities: [{ entity: TEST1 }] });
    expect(see.filled(card)).toEqual([[10, 19]]);
  });

  it("is between the handles with several ones", async () => {
    const { card } = await mountCard(two);
    expect(see.filled(card)).toEqual([[19, 23]]);
  });

  it("goes on to the end with connectend", async () => {
    const { card } = await mountCard({ ...two, connectend: true });
    expect(see.filled(card)).toEqual([
      [19, 23],
      [23, 40],
    ]);
  });

  it("follows connectprevious", async () => {
    const { card } = await mountCard({
      ...two,
      entities: [
        { entity: TEST1, connectprevious: true },
        { entity: TEST2, connectprevious: false },
      ],
    });
    expect(see.filled(card)).toEqual([[10, 19]]);
  });
});

describe("direction and orientation", () => {
  const x = (card: Element, index: number) =>
    center(see.handles(card)[index]).x;
  const y = (card: Element, index: number) =>
    center(see.handles(card)[index]).y;

  it("puts the lowest value on the left", async () => {
    const { card } = await mountCard(two);
    expect(x(card, 0)).toBeLessThan(x(card, 1));
  });

  it("puts it on the right with rtl, also in the values bar", async () => {
    const { card } = await mountCard({
      ...two,
      direction: "rtl",
      valuesbaractive: true,
    });
    expect(x(card, 0)).toBeGreaterThan(x(card, 1));
    expect(see.valuesBar(card)).toEqual(["23", "19"]);
  });

  it("puts it at the top in vertical mode", async () => {
    const { card } = await mountCard({ ...two, orientation: "vertical" });
    expect(y(card, 0)).toBeLessThan(y(card, 1));
  });

  it("puts it at the bottom in vertical mode with rtl", async () => {
    const { card } = await mountCard({
      ...two,
      orientation: "vertical",
      direction: "rtl",
    });
    expect(y(card, 0)).toBeGreaterThan(y(card, 1));
  });

  it("puts the bubbles on the left and the ticks on the right, or the opposite when mirrored", async () => {
    const vertical: Config = {
      ...two,
      orientation: "vertical",
      verticalheight: 3,
      bubblesactive: true,
      ticksactive: true,
    };
    const standard = await mountCard({
      ...vertical,
      verticallayout: "standard",
    });
    const side = (card: Element, selector: string) =>
      center(all(card, selector)[0]).x - x(card, 0);
    expect(side(standard.card, ".noUi-tooltip")).toBeLessThan(0);
    expect(side(standard.card, ".noUi-value")).toBeGreaterThan(0);

    const mirrored = await mountCard({
      ...vertical,
      verticallayout: "mirrored",
    });
    expect(side(mirrored.card, ".noUi-tooltip")).toBeGreaterThan(0);
    expect(side(mirrored.card, ".noUi-value")).toBeLessThan(0);
  });

  it("has no values bar in vertical mode", async () => {
    const { card } = await mountCard({
      ...two,
      orientation: "vertical",
      valuesbaractive: true,
      reference: { entity: REF, valuesbar: false },
    });
    expect(see.valuesBar(card)).toEqual([]);
  });

  it.each([40, 100])(
    "gives the slider %i %% of the width of the card",
    async (horizontalwidth) => {
      const { card } = await mountCard({ ...two, horizontalwidth });
      const ratio =
        one(card, ".slider").offsetWidth / one(card, "ha-card").clientWidth;
      expect(ratio * 100).toBeCloseTo(horizontalwidth, 0);
    }
  );
});

describe("values bar", () => {
  it("follows the decimals of the step", async () => {
    const { card } = await mountCard({
      ...two,
      step: 0.25,
      valuesbaractive: true,
    });
    expect(see.valuesBar(card)).toEqual(["19.00", "23.00"]);
  });

  it("shows the text, the unit and the decimals asked for", async () => {
    const { card } = await mountCard({
      ...two,
      entities: [{ entity: TEST1, text: "Min" }, { entity: TEST2 }],
      valuesbaractive: true,
      valuesbar: { showtext: true, unit: "°C", digits: "manual", nbdigits: 1 },
    });
    expect(see.valuesBar(card)).toEqual(["Min: 19.0°C", "23.0°C"]);
  });

  it("does not show the text without showtext", async () => {
    const { card } = await mountCard({
      ...two,
      entities: [{ entity: TEST1, text: "Min" }],
      valuesbaractive: true,
    });
    expect(see.valuesBar(card)).toEqual(["19"]);
  });

  it("shows times", async () => {
    const { card } = await mountCard({
      entities: [{ entity: TIME_MIN }, { entity: TIME_MAX }],
      valuesbaractive: true,
      ticksactive: true,
    });
    expect(see.valuesBar(card)).toEqual(["08:00", "20:00"]);
    expect(see.labels(card)).toEqual(["00:00", "08:00", "15:59", "23:59"]);
  });

  it("shows the position of a cover", async () => {
    const { card } = await mountCard({
      entities: [{ entity: COVER }],
      valuesbaractive: true,
    });
    expect(see.valuesBar(card)).toEqual(["60"]);
    expect(see.positions(card)).toEqual([60]);
  });
});

describe("bubbles", () => {
  it("shows one bubble per handle, with its own text, unit and decimals", async () => {
    const { card } = await mountCard({
      ...two,
      entities: [
        { entity: TEST1, text: "Min" },
        { entity: TEST2, text: "Max" },
      ],
      bubblesactive: true,
      bubbles: { showtext: true, unit: "%", digits: "manual", nbdigits: 2 },
      valuesbaractive: true,
    });
    expect(see.bubbles(card)).toEqual(["Min: 19.00%", "Max: 23.00%"]);
    expect(see.valuesBar(card)).toEqual(["19", "23"]);
  });

  it("puts each bubble above its handle", async () => {
    const { card } = await mountCard({ ...two, bubblesactive: true });
    const bubble = center(all(card, ".noUi-tooltip")[0]);
    const handle = center(see.handles(card)[0]);
    expect(bubble.x).toBeCloseTo(handle.x, 0);
    expect(bubble.y).toBeLessThan(handle.y);
  });
});

describe("ticks", () => {
  it("shows the labels and the small ticks asked for", async () => {
    const { card } = await mountCard({
      ...two,
      ticksactive: true,
      ticks: { majorticks: 5, minorticks: 4, digits: "manual", nbdigits: 1 },
    });
    expect(see.labels(card)).toEqual(["10.0", "17.5", "25.0", "32.5", "40.0"]);
    expect(see.smallTicks(card)).toBe(16);
  });

  it("puts each label at its value", async () => {
    const { card } = await mountCard({ ...two, ticksactive: true });
    for (const label of all(card, ".noUi-value")) {
      expect(center(label).x).toBeCloseTo(
        pointAt(card, Number(text(label))).x,
        0
      );
    }
  });
});

describe("reference", () => {
  const reference: Config = {
    ...two,
    referenceactive: true,
    reference: { entity: REF, text: "Ref", unit: "C" },
  };

  it("shows a mark that is not a handle", async () => {
    const { card } = await mountCard(reference);
    expect(see.reference(card)).toBe(21);
    expect(see.positions(card)).toEqual([19, 23]);
    expect(see.referenceBubble(card)).toBeUndefined();
  });

  it("shows its bubble, even without the bubbles of the handles", async () => {
    const { card } = await mountCard({
      ...reference,
      reference: { ...reference.reference, bubble: true },
    });
    expect(see.referenceBubble(card)).toBe("Ref: 21C");
    expect(see.bubbles(card)).toEqual([]);
  });

  it("shows its value in the values bar, instead of the handles", async () => {
    const { card } = await mountCard({
      ...reference,
      reference: {
        ...reference.reference,
        valuesbar: true,
        valuesbartextlarge: true,
      },
    });
    expect(see.valuesBar(card)).toEqual(["Ref: 21C"]);
    const small = await mountCard({
      ...reference,
      reference: { ...reference.reference, valuesbar: true },
    });
    const size = (element: Element) =>
      parseFloat(getComputedStyle(one(element, ".valuesbar")).fontSize);
    const smallSize = size(small.card);
    const large = await mountCard({
      ...reference,
      reference: {
        ...reference.reference,
        valuesbar: true,
        valuesbartextlarge: true,
      },
    });
    expect(size(large.card)).toBe(smallSize * 2);
  });

  it("follows the changes of Home Assistant", async () => {
    const { card, ha } = await mountCard({
      ...reference,
      reference: { ...reference.reference, valuesbar: true },
    });
    ha.set(REF, 35);
    await settle(card);
    expect(see.valuesBar(card)).toEqual(["Ref: 35C"]);
    await expect.poll(() => see.reference(card)).toBe(35);
  });
});

describe("size", () => {
  const everything: Config = {
    ...two,
    name: "All",
    valuesbaractive: true,
    bubblesactive: true,
    ticksactive: true,
  };

  // [configuration, getCardSize (masonry), min_rows of getGridOptions (sections)]
  it.each<[string, Config, number, number]>([
    ["slider alone", two, 1, 1],
    ["slider alone, compact", { ...two, format: "compact" }, 1, 0],
    ["title", { ...two, name: "T" }, 2, 1],
    ["everything", everything, 5, 3],
    ["everything, compact", { ...everything, format: "compact" }, 3, 2],
    [
      "large reference",
      {
        ...two,
        reference: { entity: REF, valuesbar: true, valuesbartextlarge: true },
      },
      3,
      2,
    ],
    ["vertical", { ...two, orientation: "vertical" }, 2, 2],
    [
      "vertical, compact",
      { ...two, orientation: "vertical", format: "compact" },
      1,
      1,
    ],
    [
      "vertical, 5 rows",
      {
        ...two,
        orientation: "vertical",
        verticalheight: 5,
        grid_options: { rows: 5 },
      },
      5,
      5,
    ],
  ])("%s", async (_name, config, size, rows) => {
    const { card } = await mountCard(config);
    expect(card.getCardSize()).toBe(size);
    expect(card.getGridOptions().min_rows).toBe(rows);
  });

  it("limits the columns of the horizontal card", async () => {
    const { card } = await mountCard(two);
    expect(card.getGridOptions()).toMatchObject({
      min_columns: 6,
      max_columns: 12,
    });
    const compact = await mountCard({ ...two, format: "compact" });
    expect(compact.card.getGridOptions()).toMatchObject({
      min_columns: 2,
      max_columns: 9,
    });
  });

  it("gives a vertical card of a masonry view the height of its rows", async () => {
    const { card } = await mountCard({
      ...two,
      orientation: "vertical",
      verticalheight: 3,
    });
    expect(card.offsetHeight).toBe(3 * 56 + 2 * 8);
  });

  it("fills the rows of the grid in a sections view", async () => {
    const { card, root } = await mountCard(
      { ...two, orientation: "vertical", grid_options: { rows: 4 } },
      { view: "sections" }
    );
    expect(card.offsetHeight).toBe(root.offsetHeight);
    expect(one(card, ".slider").offsetHeight).toBeGreaterThan(150);
  });
});

it("registers the card for the card picker of Home Assistant", () => {
  const { customCards } = window as unknown as {
    customCards: { type: string; name: string }[];
  };
  expect(
    customCards.filter((card) => card.type === "flex-slider-card")
  ).toEqual([expect.objectContaining({ name: "Flex Slider Card" })]);
});

it("gives its element to card-mod", async () => {
  const applied: unknown[][] = [];
  customElements.define(
    "card-mod",
    class extends HTMLElement {
      static applyToElement(...args: unknown[]): void {
        applied.push(args);
      }
    }
  );
  const style = { style: "ha-card { color: red; }" };
  const { card } = await mountCard({ ...two, card_mod: style });
  expect(applied).toHaveLength(1);
  expect(applied[0].slice(0, 3)).toEqual([card, "card", style]);
  expect(applied[0][5]).toBe("type-flex-slider-card");
});

it("accepts the options of UIX, which applies them itself", async () => {
  const { card } = await mountCard({
    ...two,
    uix: { style: "ha-card { color: red; }" },
  });
  expect(see.message(card)).toBeUndefined();
  expect(see.positions(card)).toEqual([19, 23]);
});

it("shows two numbers of the number domain", async () => {
  const { card } = await mountCard({
    ...two,
    entities: [{ entity: NUMBER_MIN }, { entity: NUMBER_MAX }],
  });
  expect(see.positions(card)).toEqual([20, 25]);
});

describe("the reference close to the handles (#67)", () => {
  /** What is drawn at the middle of an element: its own colors do not matter. */
  const onTop = (card: Element, element: Element, among: Element[]) => {
    const { x, y } = center(element);
    const root = one(card, "flex-slider-card-slider").shadowRoot!;
    for (const each of among) {
      (each as HTMLElement).style.setProperty("pointer-events", "auto");
    }
    return root.elementsFromPoint(x, y).find((found) => among.includes(found));
  };

  it.each<[string, Config]>([
    ["std", {}],
    ["compact", { format: "compact" }],
    ["vertical", { orientation: "vertical", verticalheight: 5 }],
  ])(
    "%s: its bubble is below those of the handles, its mark above them",
    async (_name, options) => {
      const { card, ha } = await mountCard({
        min: 10,
        max: 40,
        entities: [{ entity: TEST1 }, { entity: TEST2 }, { entity: TEST3 }],
        bubblesactive: true,
        reference: { entity: REF, text: "Ref", bubble: true, unit: "C" },
        ...options,
      });
      const mark = one(card, REFERENCE_MARK);
      const own = one(card, ".reference-bubble-origin .noUi-tooltip");
      const handles = see.handles(card);
      const bubbles = all(
        card,
        ".noUi-origin:not(.display-reference-origin) .noUi-tooltip"
      );
      for (const [index, value] of [19, 23, 26].entries()) {
        ha.set(REF, value);
        await settle(card);
        await expect.poll(() => all(card, ".noUi-state-tap")).toEqual([]);
        expect(center(own).y).toBeCloseTo(center(bubbles[index]).y, -1);
        expect(onTop(card, bubbles[index], [...bubbles, own])).toBe(
          bubbles[index]
        );
        expect(onTop(card, handles[index], [...handles, mark])).toBe(mark);
      }
      expect(see.referenceBubble(card)).toBe("Ref: 26C");
    }
  );

  it("shows one mark only", async () => {
    const { card } = await mountCard({
      ...two,
      reference: { entity: REF, bubble: true },
      adaptivestateactive: true,
      adaptivestate: {
        conditions: [{ condition: "numeric_state", entity: REF, above: 90 }],
      },
    });
    const hidden = one(card, ".reference-bubble-origin .noUi-handle");
    const style = getComputedStyle(hidden);
    expect(style.backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(style.borderTopWidth).toBe("0px");
    expect(style.boxShadow).toBe("none");
  });
});
