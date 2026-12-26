// Every card of the views of the manual tests renders, and shows what its
// configuration asks for.

import { parse } from "yaml";
import { all, createCard, see, settle, type Config } from "./harness";
import { FakeHomeAssistant } from "../fakes";

interface Item {
  type?: string;
  cards?: Item[];
  sections?: Item[];
}

const files = import.meta.glob<string>("../manual/config/dashboards/views/*.yml", {
  query: "?raw",
  import: "default",
  eager: true,
});

const dashboards = import.meta.glob<string>("../manual/config/dashboards/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
});

function cardsOf(item: Item): Config[] {
  if (item.type === "custom:flex-slider-card") {
    return [item as Config];
  }
  return [...(item.sections ?? []), ...(item.cards ?? [])].flatMap(cardsOf);
}

const views = Object.entries(files).map(([path, content]) => {
  const view = parse(content) as Item;
  return {
    name: path.split("/").at(-1)!,
    kind: view.type === "sections" ? ("sections" as const) : ("masonry" as const),
    cards: cardsOf(view),
  };
});

it("finds the views of the dashboards", () => {
  const used = Object.values(dashboards).flatMap((content) =>
    [...content.matchAll(/!include views\/(\S+)/g)].map((match) => match[1]),
  );
  expect(views.length).toBeGreaterThan(0);
  expect(used.sort()).toEqual(views.map((view) => view.name).sort());
});

describe.each(views)("$name", ({ kind, cards }) => {
  it(`renders its ${cards.length} card(s) without error`, async () => {
    expect(cards.length).toBeGreaterThan(0);
    const ha = new FakeHomeAssistant();
    const mounted = cards.map((config) => createCard(config, { ha, view: kind }));
    document.body.replaceChildren(...mounted.map(({ root }) => root));
    await settle();

    mounted.forEach(({ card }, index) => {
      const config = cards[index];
      const label = `card ${index + 1} (${config.name ?? "without title"})`;
      const handles = config.entities?.length ?? 2; // 2: entity_min and entity_max
      const vertical = config.orientation === "vertical";
      const reference = config.reference?.entity ? config.reference : undefined;
      const referenceBar = reference?.valuesbar === true && !vertical;

      expect.soft(see.message(card), label).toBeUndefined();
      expect.soft(see.title(card), label).toBe(config.name);
      expect.soft(see.handles(card), label).toHaveLength(handles);
      if (!config.bubbles?.dragonly) {
        expect.soft(see.bubbles(card), label).toHaveLength(config.bubblesactive ? handles : 0);
      }
      expect.soft(see.referenceBubble(card) !== undefined, label).toBe(reference?.bubble === true);
      expect.soft(see.valuesBar(card), label).toHaveLength(
        referenceBar ? 1 : config.valuesbaractive && !vertical ? handles : 0,
      );
      const labels = config.ticksactive ? (config.ticks?.majorticks ?? 4) : 0;
      expect.soft(see.labels(card), label).toHaveLength(labels);
      expect.soft(see.smallTicks(card), label).toBe(labels && (labels - 1) * (config.ticks?.minorticks ?? 0));
      expect.soft(see.led(card) !== undefined, label).toBe(config.adaptivestateactive === true);
      expect.soft(all(card, ".noUi-vertical").length > 0, label).toBe(vertical);
      expect.soft(card.getBoundingClientRect().height, label).toBeGreaterThan(20);
    });
  });
});
