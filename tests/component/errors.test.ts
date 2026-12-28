// What the card shows when it cannot work.

import {
  createCard,
  grab,
  mountCard,
  moveTo,
  release,
  see,
  settle,
  sleep,
  type Config,
} from "./harness";
import {
  COVER,
  FakeHomeAssistant,
  REF,
  TEST1,
  TEST2,
  TIME_MIN,
} from "../fakes";

const one: Config = { entities: [{ entity: TEST1 }] };

const two: Config = {
  min: 10,
  max: 40,
  entities: [{ entity: TEST1 }, { entity: TEST2 }],
  valuesbaractive: true,
};

/** Run `action`, and return the errors that the card lets go. */
async function uncaught(action: () => Promise<void>): Promise<string[]> {
  const errors: string[] = [];
  const listener = (event: PromiseRejectionEvent): void => {
    errors.push(String((event.reason as Error).message));
    event.preventDefault();
  };
  window.addEventListener("unhandledrejection", listener);
  await action();
  await sleep(50);
  window.removeEventListener("unhandledrejection", listener);
  return errors;
}

describe("wrong configuration", () => {
  it.each<[string, Config, string]>([
    [
      "no entity",
      { entities: [] },
      "You need to define at least one entity in 'entities'",
    ],
    [
      "empty entity",
      { entities: [{ entity: "" }] },
      "You need to define Entity 1",
    ],
    [
      "min above max",
      { ...one, min: 50, max: 40 },
      "Invalid range: min (50) cannot be greater than max (40)",
    ],
    [
      "domains mixed",
      { entities: [{ entity: TEST1 }, { entity: COVER }] },
      "All configured entities must use compatible domains",
    ],
    [
      "unsupported domain",
      { entities: [{ entity: "light.lamp" }] },
      "Unexpected 'entity_light.lamp' domain",
    ],
    [
      "two values bars",
      {
        ...one,
        valuesbaractive: true,
        reference: { entity: REF, valuesbar: true },
      },
      "Cannot use both entity values bar and reference values bar",
    ],
  ])("%s", async (_name, config, message) => {
    const { card } = await mountCard(config);
    expect(see.message(card)).toBe(message);
  });

  it("names the wrong option", async () => {
    const { card } = await mountCard({
      ...one,
      format: "big",
    } as unknown as Config);
    expect(see.message(card)).toContain("format");
    const unknown = await mountCard({ ...one, colour: "red" });
    expect(see.message(unknown.card)).toContain("colour");
  });

  // Expander Card gives it to the cards that it contains (#61)
  it.each([true, false])(
    "accepts disabled: %s, which Home Assistant reads",
    async (disabled) => {
      const { card } = await mountCard({
        entities: [{ entity: TEST1 }],
        valuesbaractive: true,
        disabled,
      });
      expect(see.message(card)).toBeUndefined();
      expect(see.valuesBar(card)).toEqual(["19"]);
    }
  );

  it("still gives a size to Home Assistant", async () => {
    const { card } = await mountCard({ entities: [] });
    expect(card.getCardSize()).toBe(1);
    expect(card.getGridOptions()).toEqual({});
  });

  it("shows the card once the configuration is right", async () => {
    const { card, ha } = await mountCard({ entities: [] });
    card.setConfig({ type: "custom:flex-slider-card", ...one });
    ha.set(TEST1, 40);
    await settle(card);
    expect(see.message(card)).toBeUndefined();
    expect(see.positions(card)).toEqual([40]);
  });
});

describe("entities", () => {
  it("shows a message for a missing entity, then the card once it is there", async () => {
    const ha = new FakeHomeAssistant();
    ha.remove(TEST2);
    const { card } = await mountCard(
      { entities: [{ entity: TEST1 }, { entity: TEST2 }] },
      { ha }
    );
    expect(see.message(card)).toBe("Entities not found");
    ha.set(TEST2, 50);
    await settle(card);
    expect(see.message(card)).toBeUndefined();
    expect(see.positions(card)).toEqual([19, 50]);
  });

  it("shows the card when a missing entity comes back with the same value (#72)", async () => {
    const { card, ha } = await mountCard(two);
    ha.remove(TEST2);
    await settle(card);
    expect(see.message(card)).toBe("Entities not found");
    ha.set(TEST2, "23.0");
    await settle(card);
    expect(see.message(card)).toBeUndefined();
    expect(see.positions(card)).toEqual([19, 23]);
  });

  it("raises no error with a values bar and a missing entity (#73)", async () => {
    const ha = new FakeHomeAssistant();
    ha.remove(TEST2);
    const errors = await uncaught(async () => {
      const { card, root } = createCard(two, { ha });
      document.body.replaceChildren(root);
      await sleep(50);
      expect(see.message(card)).toBe("Entities not found");
    });
    expect(errors).toEqual([]);
  });

  it.each(["at first", "for a while"])(
    "the values bar follows the handle when an entity was missing %s (#73)",
    async (when) => {
      const ha = new FakeHomeAssistant();
      if (when === "at first") {
        ha.remove(TEST2);
      }
      const { card } = await mountCard(two, { ha });
      ha.remove(TEST2);
      await settle(card);
      ha.set(TEST2, "24.0");
      await settle(card);
      await grab(card, 0);
      await moveTo(card, 21);
      expect(see.valuesBar(card)).toEqual(["21", "24"]);
      await release(card);
    }
  );

  it("shows a message for a cover without position, then the card (#74)", async () => {
    const ha = new FakeHomeAssistant();
    ha.set(COVER, "open", {});
    const { card, root } = createCard(
      { entities: [{ entity: COVER }] },
      { ha }
    );
    const errors = await uncaught(async () => {
      document.body.replaceChildren(root);
      await sleep(50);
    });
    const message = `Cover entity '${COVER}' does not expose a numeric current_position`;
    expect(errors).toEqual([]);
    expect(see.message(card)).toBe(message);

    ha.set(COVER, "open", { current_position: 60 });
    await settle(card);
    expect(see.message(card)).toBeUndefined();
    expect(see.positions(card)).toEqual([60]);

    // The same position as before
    ha.set(COVER, "open", {});
    await settle(card);
    expect(see.message(card)).toBe(message);
    ha.set(COVER, "open", { current_position: 60 });
    await settle(card);
    expect(see.message(card)).toBeUndefined();
  });

  it("shows a message for a missing reference", async () => {
    const ha = new FakeHomeAssistant();
    ha.remove(REF);
    const { card } = await mountCard(
      { ...one, reference: { entity: REF } },
      { ha }
    );
    expect(see.message(card)).toBe("Entities not found");
  });

  it("refuses an input_datetime with a date", async () => {
    const ha = new FakeHomeAssistant();
    ha.set(TIME_MIN, "2026-12-26 08:00:00", { has_date: true, has_time: true });
    const { card } = await mountCard(
      { entities: [{ entity: TIME_MIN }] },
      { ha }
    );
    expect(see.message(card)).toBe(
      `Entity '${TIME_MIN}' must be a time-only input_datetime (has_time: true, has_date: false); ` +
        "got has_time: true, has_date: true"
    );
  });
});

it("shows the last values when it comes back in the page", async () => {
  const { card, root, ha } = await mountCard({ ...one, valuesbaractive: true });
  root.remove();
  ha.set(TEST1, 15);
  document.body.append(root);
  await settle(card);
  expect(see.valuesBar(card)).toEqual(["15"]);
  await expect.poll(() => see.positions(card)).toEqual([15]);
});
