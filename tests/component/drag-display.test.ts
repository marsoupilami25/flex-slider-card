// What the card shows while the user moves a handle, and when Home Assistant
// changes something or refuses the new value.

import {
  drag,
  grab,
  mountCard,
  moveTo,
  release,
  see,
  settle,
  type Config,
} from "./harness";
import { REF, TEST1, TEST2, TEST3 } from "../fakes";
import { expectCalls } from "./checks";

const three: Config = {
  min: 10,
  max: 40,
  step: 1,
  entities: [{ entity: TEST1 }, { entity: TEST2 }, { entity: TEST3 }],
};

describe("display during a move", () => {
  it("shows the value in the values bar, highlighted, until the release", async () => {
    const { card } = await mountCard({ ...three, valuesbaractive: true });
    await grab(card, 0);
    await settle(card);
    expect(see.editing(card)).toEqual(["19"]);
    await moveTo(card, 21);
    expect(see.valuesBar(card)).toEqual(["21", "23", "26"]);
    expect(see.editing(card)).toEqual(["21"]);
    await release(card);
    expect(see.valuesBar(card)).toEqual(["21", "23", "26"]);
    expect(see.editing(card)).toEqual([]);
  });

  it("shows the value in the bubble", async () => {
    const { card } = await mountCard({ ...three, bubblesactive: true });
    await grab(card, 0);
    await moveTo(card, 21);
    expect(see.bubbles(card)).toEqual(["21", "23", "26"]);
    await release(card);
  });

  it("dragonly: shows only the bubble of the handle that moves", async () => {
    const { card } = await mountCard({
      ...three,
      bubblesactive: true,
      bubbles: { dragonly: true },
      reference: { entity: REF, bubble: true },
    });
    expect(see.bubbles(card)).toEqual([]);
    expect(see.referenceBubble(card)).toBe("21");
    await grab(card, 1);
    await moveTo(card, 24);
    await expect.poll(() => see.bubbles(card)).toEqual(["24"]);
    await release(card);
    await expect.poll(() => see.bubbles(card)).toEqual([]);
  });
});

describe("changes of Home Assistant during a move", () => {
  it("does not move the handles under the hand of the user, then catches up", async () => {
    const { card, ha } = await mountCard({
      ...three,
      reference: { entity: REF },
    });
    await grab(card, 0);
    await moveTo(card, 21);
    ha.set(REF, 35);
    await settle(card);
    expect(see.positions(card)).toEqual([21, 23, 26]);
    expect(see.reference(card)).toBe(21);
    await moveTo(card, 19);
    await release(card);
    expect(ha.calls).toEqual([]);
    await expect.poll(() => see.reference(card)).toBe(35);
    expect(see.positions(card)).toEqual([19, 23, 26]);
  });

  it("shows a reference that changed, after a move that changes an entity (#75)", async () => {
    const { card, ha } = await mountCard({
      ...three,
      reference: { entity: REF },
    });
    await grab(card, 0);
    await moveTo(card, 21);
    ha.set(REF, 35);
    await release(card);
    await expect.poll(() => see.reference(card)).toBe(35);
    expect(see.positions(card)).toEqual([21, 23, 26]);
  });

  it("shows what changed while Home Assistant was answering (#75)", async () => {
    const { card, ha } = await mountCard({
      ...three,
      reference: { entity: REF },
    });
    let answer = (): void => undefined;
    const { callService } = ha.hass;
    ha.hass.callService = async (...call) => {
      await new Promise<void>((resolve) => {
        answer = resolve;
      });
      await callService(...call);
    };
    card.hass = { ...ha.hass };
    await drag(card, 0, 21);
    // The entity of the moved handle still has its old value
    card.hass = {
      ...ha.hass,
      states: {
        ...ha.hass.states,
        [REF]: { ...ha.hass.states[REF], state: "35" },
      },
    };
    await settle(card);
    expect(see.positions(card)).toEqual([21, 23, 26]);
    ha.set(REF, 35);
    answer();
    await expect.poll(() => see.reference(card)).toBe(35);
    await expect.poll(() => see.positions(card)).toEqual([21, 23, 26]);
    expectCalls(ha, ["input_number.set_value", TEST1, { value: 21 }]);
  });
});

describe("refused by Home Assistant", () => {
  it.each<[string, unknown, string]>([
    ["an error", new Error("Not allowed"), "Not allowed"],
    [
      "the error object of a service call",
      { code: "home_assistant_error", message: "Out of range" },
      "Out of range",
    ],
    [
      "something else",
      "timeout",
      "Error occurred while updating slider values: timeout",
    ],
  ])(
    "puts the handle back and shows the message: %s",
    async (_name, failure, message) => {
      const { card, ha, notifications } = await mountCard({
        ...three,
        valuesbaractive: true,
      });
      ha.failure = failure;
      await drag(card, 0, 21);
      expect(notifications).toEqual([message]);
      expect(see.valuesBar(card)).toEqual(["19", "23", "26"]);
      await expect.poll(() => see.positions(card)).toEqual([19, 23, 26]);
    }
  );
});
