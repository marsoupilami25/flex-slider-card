// The known bugs of the card: what it should do, and what it does today.
// A test passes as long as the bug is there, exactly as described. Once the bug
// is fixed, the test fails: write a normal test instead.

import { grab, mountCard, moveTo, release, type Config } from "./harness";
import { TEST1, TEST2 } from "../fakes";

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
