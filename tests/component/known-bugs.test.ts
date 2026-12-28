// The known bugs of the card: what it should do, and what it does today.
// A test passes as long as the bug is there, exactly as described. Once the bug
// is fixed, the test fails: write a normal test instead.

import {
  createCard,
  drag,
  grab,
  mountCard,
  moveTo,
  one,
  release,
  see,
  settle,
  sleep,
  type Config,
} from "./harness";
import { COVER, FakeHomeAssistant, REF, TEST1, TEST2 } from "../fakes";

const two: Config = {
  min: 10,
  max: 40,
  entities: [{ entity: TEST1 }, { entity: TEST2 }],
  valuesbaractive: true,
};

interface Result {
  got: unknown;
  expected: unknown;
  today: unknown;
}

function knownBug(name: string, check: () => Promise<Result>): void {
  it(name, async () => {
    const { got, expected, today } = await check();
    expect(got, "Fixed? Then write a normal test instead").not.toEqual(
      expected
    );
    expect(got).toEqual(today);
  });
}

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

knownBug(
  "an entity changed by Home Assistant during the move of another one gets its old value back",
  async () => {
    const { card, ha } = await mountCard(two);
    await grab(card, 0);
    await moveTo(card, 21);
    ha.set(TEST2, "30.0");
    await release(card);
    return {
      got: [ha.state(TEST1), ha.state(TEST2)],
      expected: ["21.0", "30.0"],
      today: ["21.0", "23.0"],
    };
  }
);

knownBug(
  "a reference changed during a move stays at its old place after the move",
  async () => {
    const { card, ha } = await mountCard({
      ...two,
      reference: { entity: REF },
    });
    await grab(card, 0);
    await moveTo(card, 21);
    ha.set(REF, 35);
    await release(card);
    await sleep(400);
    return { got: see.reference(card), expected: 35, today: 21 };
  }
);

knownBug(
  "the message stays when a missing entity comes back with the same value",
  async () => {
    const { card, ha } = await mountCard(two);
    ha.remove(TEST2);
    await settle(card);
    ha.set(TEST2, "23.0");
    await settle(card);
    return {
      got: see.message(card),
      expected: undefined,
      today: "Entities not found",
    };
  }
);

knownBug(
  "an unavailable entity gets a value when another handle moves",
  async () => {
    const { card, ha } = await mountCard(two);
    ha.set(TEST1, "unavailable");
    await drag(card, 1, 30);
    return {
      got: ha.calls.map((call) => [call.entity, call.data.value]),
      expected: [[TEST2, 30]],
      today: [
        [TEST1, 19],
        [TEST2, 30],
      ],
    };
  }
);

knownBug("the value of an unavailable entity is NaN", async () => {
  const { card, ha } = await mountCard(two);
  ha.set(TEST1, "unavailable");
  await settle(card);
  return {
    got: see.valuesBar(card).includes("NaN"),
    expected: false,
    today: true,
  };
});

knownBug(
  "a card with a values bar and a missing entity raises an error",
  async () => {
    const ha = new FakeHomeAssistant();
    ha.remove(TEST2);
    const got = await uncaught(async () => {
      const { card, root } = createCard(two, { ha });
      document.body.replaceChildren(root);
      await sleep(50);
      expect(see.message(card)).toBe("Entities not found");
    });
    return {
      got,
      expected: [],
      today: ["Cannot read properties of null (reading 'setCallbacks')"],
    };
  }
);

knownBug(
  "the values bar does not follow the handle once an entity was missing",
  async () => {
    const { card, ha } = await mountCard(two);
    ha.remove(TEST2);
    await settle(card);
    expect(see.message(card)).toBe("Entities not found");
    ha.set(TEST2, "24.0");
    await settle(card);
    await grab(card, 0);
    await moveTo(card, 21);
    const got = see.valuesBar(card);
    await release(card);
    return { got, expected: ["21", "24"], today: ["19", "24"] };
  }
);

knownBug(
  "a cover without position raises an error, and the card shows nothing",
  async () => {
    const ha = new FakeHomeAssistant();
    ha.set(COVER, "unavailable", {});
    const { card, root } = createCard(
      { entities: [{ entity: COVER }] },
      { ha }
    );
    const errors = await uncaught(async () => {
      document.body.replaceChildren(root);
      await sleep(50);
    });
    const message = `Cover entity '${COVER}' does not expose a numeric current_position`;
    return {
      got: { errors, shown: see.message(card) },
      expected: { errors: [], shown: message },
      today: { errors: [message], shown: undefined },
    };
  }
);

describe.each(["std", "compact"] as const)("%s", (format) => {
  knownBug("the title of an inactive card is not grey", async () => {
    document.documentElement.style.setProperty(
      "--disabled-text-color",
      "rgb(189, 189, 189)"
    );
    document.documentElement.style.setProperty(
      "--primary-text-color",
      "rgb(20, 20, 20)"
    );
    const { card } = await mountCard({
      ...two,
      name: "Title",
      format,
      adaptivestateactive: true,
      adaptivestate: {
        conditions: [{ condition: "numeric_state", entity: REF, above: 90 }],
      },
    });
    expect(see.led(card)).toBe("off");
    const got = getComputedStyle(one(card, ".title")).color;
    document.documentElement.removeAttribute("style");
    return { got, expected: "rgb(189, 189, 189)", today: "rgb(20, 20, 20)" };
  });
});

knownBug(
  "with fixed handles and values not in order, the handle and the values bar do not agree",
  async () => {
    const ha = new FakeHomeAssistant();
    ha.set(TEST1, "28.0");
    const { card } = await mountCard(
      { ...two, handlesbehavior: "fixed" },
      { ha }
    );
    return {
      got: {
        handle: see.positions(card)[0],
        valuesBar: see.valuesBar(card)[0],
      },
      expected: { handle: 28, valuesBar: "28" },
      today: { handle: 23, valuesBar: "28" },
    };
  }
);

knownBug("a condition on the number of columns is always true", async () => {
  const { card } = await mountCard({
    ...two,
    adaptivestateactive: true,
    adaptivestate: { conditions: [{ condition: "view_columns", min: 99 }] },
  });
  return { got: see.led(card), expected: "off", today: "on" };
});
