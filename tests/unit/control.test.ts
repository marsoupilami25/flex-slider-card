// The control test of the unit tests: a wrong clock, on purpose. It passes only
// if the check of the time conditions detects it.

import { checkConditionsMet } from "../../src/conditional/flex-slider-card-validate-condition";
import { FakeHomeAssistant } from "../fakes";

afterEach(() => {
  vi.useRealTimers();
});

it("detects a time condition that gives a wrong result", () => {
  const { hass } = new FakeHomeAssistant();
  const night = () =>
    checkConditionsMet(
      [{ condition: "time", after: "22:00", before: "06:00" }],
      hass,
      {}
    );
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 0, 15, 23, 0));
  expect(night()).toBe(true);

  vi.setSystemTime(new Date(2026, 0, 15, 12, 0)); // the mistake
  // The reason counts: the condition gives a result, only this result is wrong
  expect(() => expect(night()).toBe(true)).toThrow(/expected false to be true/);
});
