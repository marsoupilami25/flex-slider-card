// The conditions of the adaptive state, without the time (time.test.ts).

import {
  checkConditionsMet,
  validateConditionalConfig,
  type Condition,
} from "../../src/conditional/flex-slider-card-validate-condition";
import { COVER, FakeHomeAssistant, REF, TEST1, TEST2 } from "../fakes";

const { hass } = new FakeHomeAssistant(); // TEST1: 19.0, TEST2: 23.0, REF: 21.0, COVER: open, 60

const met = (condition: object, context = {}): boolean =>
  checkConditionsMet([condition as Condition], hass, context);

const yes = { condition: "state", entity: REF, state: "21.0" };
const no = { condition: "state", entity: REF, state: "0" };

describe("state", () => {
  it.each<[string, object, boolean]>([
    ["same state", { state: "21.0" }, true],
    ["other state", { state: "21" }, false],
    ["one of several states", { state: ["1", "21.0"] }, true],
    ["none of several states", { state: ["1", "2"] }, false],
    ["state_not, same state", { state_not: "21.0" }, false],
    ["state_not, other state", { state_not: "1" }, true],
    ["state_not, one of several states", { state_not: ["1", "21.0"] }, false],
    ["neither state nor state_not", {}, false],
    ["state of another entity", { state: TEST1 }, false],
    ["state of the same entity", { state: REF }, true],
    ["one of several entities", { state: [TEST1, REF] }, true],
    ["missing entity", { entity: "input_number.none", state: "21.0" }, false],
    [
      "missing entity, unknown",
      { entity: "input_number.none", state: "unknown" },
      true,
    ],
    [
      "attribute, compared as text",
      { entity: COVER, attribute: "current_position", state: "60" },
      true,
    ],
    [
      "missing attribute, unknown",
      { entity: COVER, attribute: "none", state: "unknown" },
      true,
    ],
  ])("%s", (_name, options, expected) => {
    expect(met({ condition: "state", entity: REF, ...options })).toBe(expected);
  });

  it("is the default condition", () => {
    expect(met({ entity: REF, state: "21.0" })).toBe(true);
    expect(met({ entity: REF, state: "1" })).toBe(false);
  });

  it("uses the entity of the context when it has none", () => {
    expect(
      met({ condition: "state", state: "19.0" }, { entity_id: TEST1 })
    ).toBe(true);
    expect(met({ condition: "state", state: "19.0" })).toBe(false);
  });
});

describe("numeric_state", () => {
  it.each<[string, object, boolean]>([
    ["above", { above: 20 }, true],
    ["above, limit excluded", { above: 21 }, false],
    ["below", { below: 22 }, true],
    ["below, limit excluded", { below: 21 }, false],
    ["between", { above: 20, below: 22 }, true],
    ["not between", { above: 10, below: 20 }, false],
    ["limit as text", { above: "20.5" }, true],
    ["limit from entities", { above: TEST1, below: TEST2 }, true],
    ["limit from an entity, not met", { above: TEST2 }, false],
    ["a limit that is no number is ignored", { above: "abc" }, true],
    [
      "attribute",
      { entity: COVER, attribute: "current_position", above: 50 },
      true,
    ],
    ["state that is no number", { entity: COVER, above: 0 }, false],
    ["missing entity", { entity: "input_number.none", above: 0 }, false],
  ])("%s", (_name, options, expected) => {
    expect(met({ condition: "numeric_state", entity: REF, ...options })).toBe(
      expected
    );
  });

  it("uses the entity of the context when it has none", () => {
    expect(
      met({ condition: "numeric_state", below: 20 }, { entity_id: TEST1 })
    ).toBe(true);
  });
});

describe("view_columns", () => {
  it.each<[number | undefined, object, boolean]>([
    [2, { min: 2 }, true],
    [1, { min: 2 }, false],
    [3, { max: 3 }, true],
    [4, { max: 3 }, false],
    [2, { min: 1, max: 3 }, true],
    [undefined, { min: 5 }, true],
  ])("%s columns, %o", (max_columns, options, expected) => {
    expect(
      met({ condition: "view_columns", ...options }, { max_columns })
    ).toBe(expected);
  });
});

describe("screen", () => {
  it.each([true, false])("follows the media query: %s", (matches) => {
    const matchMedia = vi
      .spyOn(window, "matchMedia")
      .mockReturnValue({ matches } as MediaQueryList);
    expect(
      met({ condition: "screen", media_query: "(min-width: 768px)" })
    ).toBe(matches);
    expect(matchMedia).toHaveBeenCalledWith("(min-width: 768px)");
  });

  it("is not met without media query", () => {
    expect(met({ condition: "screen" })).toBe(false);
  });
});

describe("and, or, not", () => {
  it.each<[string, object[], boolean]>([
    ["and", [yes, yes], true],
    ["and", [yes, no], false],
    ["and", [], true],
    ["or", [no, yes], true],
    ["or", [no, no], false],
    ["or", [], false],
    ["not", [no], true],
    ["not", [yes], false],
    ["not", [yes, no], true],
    ["not", [], false],
  ])("%s %j: %s", (condition, conditions, expected) => {
    expect(met({ condition, conditions })).toBe(expected);
  });

  it.each(["and", "or", "not"])("%s without list is met", (condition) => {
    expect(met({ condition })).toBe(true);
  });

  it("can be nested, and keeps the context", () => {
    const nested = {
      condition: "and",
      conditions: [
        {
          condition: "or",
          conditions: [no, { condition: "numeric_state", above: 18 }],
        },
        yes,
      ],
    };
    expect(met(nested, { entity_id: TEST1 })).toBe(true);
    expect(met(nested, { entity_id: "input_number.none" })).toBe(false);
  });
});

it("needs all the conditions of the list", () => {
  const list = (...conditions: object[]) =>
    checkConditionsMet(conditions as Condition[], hass, {});
  expect(list()).toBe(true);
  expect(list(yes, yes)).toBe(true);
  expect(list(yes, no)).toBe(false);
});

describe("validation", () => {
  const valid = (condition: object): boolean =>
    validateConditionalConfig([condition as Condition]);

  it.each<object>([
    { condition: "state", state: "on" },
    { condition: "state", state_not: "on" },
    { state: "on" },
    { condition: "numeric_state", above: 0 },
    { condition: "numeric_state", below: 0 },
    { condition: "view_columns", min: 1 },
    { condition: "view_columns", max: 1 },
    { condition: "screen", media_query: "" },
    { condition: "and", conditions: [] },
    { condition: "or", conditions: [] },
    { condition: "not", conditions: [] },
    { condition: "time", after: "08:00" },
    { condition: "time", before: "08:00:30" },
    { condition: "time", after: "22:00", before: "06:00" },
    { condition: "time", weekdays: ["mon", "sun"] },
  ])("accepts %j", (condition) => {
    expect(valid(condition)).toBe(true);
  });

  it.each<object>([
    { condition: "state" },
    {},
    { condition: "numeric_state" },
    { condition: "view_columns" },
    { condition: "screen" },
    { condition: "and" },
    { condition: "or" },
    { condition: "not" },
    { condition: "time" },
    { condition: "time", after: "", before: "" },
    { condition: "time", weekdays: [] },
    { condition: "time", after: "25:00" },
    { condition: "time", before: "8h" },
    { condition: "time", after: "08:00", before: "08:00" },
    { condition: "time", weekdays: ["monday"] },
    { condition: "time", after: "08:00", weekdays: ["mon", "x"] },
  ])("refuses %j", (condition) => {
    expect(valid(condition)).toBe(false);
  });

  it("refuses the list for one wrong condition", () => {
    expect(
      validateConditionalConfig([yes, { condition: "state" }] as Condition[])
    ).toBe(false);
  });
});
