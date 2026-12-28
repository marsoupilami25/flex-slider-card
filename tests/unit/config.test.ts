// The configuration: default values, limits, errors and old options.

import type { FlexSliderCardConfig } from "../../src/config/flex-slider-card-config-type";
import { FlexSliderCardConfigMngr } from "../../src/config/flex-slider-card-config-mngr";
import {
  COVER,
  FakeHomeAssistant,
  NUMBER_MIN,
  REF,
  TEST1,
  TEST2,
  TEST3,
  TIME_MAX,
  TIME_MIN,
} from "../fakes";

const read = (config: object): FlexSliderCardConfigMngr =>
  new FlexSliderCardConfigMngr({
    type: "custom:flex-slider-card",
    entities: [{ entity: TEST1 }, { entity: TEST2 }],
    ...config,
  } as FlexSliderCardConfig);

it("has default values", () => {
  const config = read({});
  expect(config).toMatchObject({
    isStd: true,
    isCompact: false,
    hasTitle: false,
    title: "",
    min: 0,
    max: 100,
    step: 1,
    direction: "ltr",
    orientation: "horizontal",
    isVertical: false,
    verticalLayout: "standard",
    handlesBehavior: "fixed",
    sliderHorizontalWidth: 90,
    hasValuesBar: false,
    nbdigitsValuesBar: 0,
    unitValuesBar: "",
    showTextValuesBar: false,
    hasBubbles: false,
    nbdigitsBubbles: 0,
    unitBubbles: "",
    showTextBubbles: false,
    isDragOnlyBubbles: false,
    hasTicks: false,
    nbdigitsTicks: 0,
    majorticks: 4,
    minorticks: 0,
    hasReference: false,
    referenceUnit: "",
    isAdaptative: false,
    adaptiveStateConditions: [],
    isEditableWhenLinkedInactive: false,
  });
  expect(config.sliderVerticalHeight).toBeUndefined();
});

it("does not change the configuration of the user", () => {
  const config = {
    type: "custom:flex-slider-card",
    entity_min: TEST1,
    entity_max: TEST2,
    valuesbar: { mintext: "Min" },
  };
  const before = structuredClone(config);
  new FlexSliderCardConfigMngr(config as unknown as FlexSliderCardConfig);
  expect(config).toEqual(before);
});

describe("range", () => {
  it("accepts min equal to max", () => {
    expect(read({ min: 5, max: 5 })).toMatchObject({ min: 5, max: 5 });
  });

  it("is a whole day for times, with a step in whole minutes", () => {
    const entities = [{ entity: TIME_MIN }, { entity: TIME_MAX }];
    expect(read({ entities, min: 5, max: 10, step: 2.6 })).toMatchObject({
      min: 0,
      max: 1439,
      step: 3,
    });
    expect(read({ entities, step: 0.1 }).step).toBe(1);
  });

  it("accepts a cover from 0 to 100", () => {
    expect(
      read({ entities: [{ entity: COVER }], min: 0, max: 100 })
    ).toMatchObject({ min: 0, max: 100 });
  });

  it.each<[object, string]>([
    [
      { min: 2, max: 1 },
      "Invalid range: min (2) cannot be greater than max (1)",
    ],
    [{ min: 200 }, "Invalid range: min (200) cannot be greater than max (100)"],
    [{ step: 0 }, "Invalid step '0', expected a number > 0"],
    [{ step: -1 }, "Invalid step '-1', expected a number > 0"],
    [{ min: "1" }, 'Invalid "min": expected number, got 1'],
    [{ max: "1" }, 'Invalid "max": expected number, got 1'],
    [{ step: "1" }, 'Invalid "step": expected number, got 1'],
    [
      { entities: [{ entity: COVER }], min: -1 },
      "Invalid cover range: min (-1) must be between 0 and 100",
    ],
    [
      { entities: [{ entity: COVER }], min: 101 },
      "Invalid cover range: min (101) must be between 0 and 100",
    ],
    [
      { entities: [{ entity: COVER }], max: 101 },
      "Invalid cover range: max (101) must be between 0 and 100",
    ],
    [
      { entities: [{ entity: COVER }], max: -1 },
      "Invalid cover range: max (-1) must be between 0 and 100",
    ],
  ])("refuses %j", (config, message) => {
    expect(() => read(config)).toThrow(new Error(message));
  });
});

describe("size", () => {
  it.each([10, 100])("accepts a width of %i", (horizontalwidth) => {
    expect(read({ horizontalwidth }).sliderHorizontalWidth).toBe(
      horizontalwidth
    );
  });

  it.each([9, 101])("refuses a width of %i", (horizontalwidth) => {
    expect(() => read({ horizontalwidth })).toThrow(
      new Error("horizontalwidth must be between 10 and 100")
    );
  });

  it.each<["std" | "compact", number]>([
    ["std", 2],
    ["compact", 1],
  ])("accepts a height from %s: %i to 12", (format, min) => {
    const height = (verticalheight?: number) =>
      read({ format, orientation: "vertical", verticalheight });
    expect(height(min).sliderVerticalHeight).toBe(min);
    expect(height(12).sliderVerticalHeight).toBe(12);
    expect(height().sliderVerticalHeightDefault).toBe(min);
    for (const wrong of [min - 1, 13]) {
      expect(() => height(wrong)).toThrow(
        new Error(`verticalheight must be between ${min} and 12`)
      );
    }
  });

  it("ignores the width in vertical mode, and the height in horizontal mode", () => {
    expect(() =>
      read({ orientation: "vertical", horizontalwidth: 5 })
    ).not.toThrow();
    expect(read({ verticalheight: 50 }).sliderVerticalHeight).toBeUndefined();
  });
});

it("has no values bar in vertical mode", () => {
  const config = read({
    orientation: "vertical",
    valuesbaractive: true,
    reference: { entity: REF, valuesbar: true },
  });
  expect(config.hasValuesBar).toBe(false);
  expect(config.hasReferenceValuesBar).toBe(false);
});

describe("decimals", () => {
  it.each<[number, number]>([
    [1, 0],
    [0.5, 1],
    [0.25, 2],
  ])("follow the step by default: %d gives %i", (step, digits) => {
    expect(read({ step })).toMatchObject({
      nbdigitsValuesBar: digits,
      nbdigitsBubbles: digits,
      nbdigitsTicks: digits,
    });
    expect(
      read({ step, bubbles: { digits: "auto", nbdigits: 5 } }).nbdigitsBubbles
    ).toBe(digits);
  });

  it("are free in manual mode", () => {
    const manual = { digits: "manual", nbdigits: 3 };
    expect(
      read({ valuesbar: manual, bubbles: manual, ticks: manual })
    ).toMatchObject({
      nbdigitsValuesBar: 3,
      nbdigitsBubbles: 3,
      nbdigitsTicks: 3,
    });
    expect(read({ ticks: { digits: "manual" } }).nbdigitsTicks).toBe(0);
  });

  it.each(["valuesbar", "bubbles", "ticks"])(
    "cannot be negative: %s",
    (part) => {
      expect(() =>
        read({ [part]: { digits: "manual", nbdigits: -1 } })
      ).toThrow(new Error("nbdigits must be >= 0"));
    }
  );
});

describe("ticks", () => {
  it("accepts the lowest values", () => {
    expect(read({ ticks: { majorticks: 2, minorticks: 0 } })).toMatchObject({
      majorticks: 2,
      minorticks: 0,
    });
  });

  it.each<[object, string]>([
    [{ majorticks: 1 }, "majorticks must be >= 2"],
    [{ minorticks: -1 }, "minorticks must be >= 0"],
  ])("refuses %j", (ticks, message) => {
    expect(() => read({ ticks })).toThrow(new Error(message));
  });
});

describe("wrong options", () => {
  it.each<[object, string]>([
    [{ format: "big" }, "Invalid FlexSliderCardFormat: big"],
    [{ direction: "up" }, "Invalid FlexSliderCardDirection: up"],
    [
      { orientation: "diagonal" },
      "Invalid FlexSliderCardOrientation: diagonal",
    ],
    [{ verticallayout: "x" }, "Invalid FlexSliderCardVerticalLayout: x"],
    [{ handlesbehavior: "x" }, "Invalid FlexSliderCardHandlesBehavior: x"],
    [{ bubbles: { digits: "x" } }, "Invalid FlexSliderCardDigits: x"],
    [{ name: 5 }, 'Invalid "name": expected string, got 5'],
    [{ connectend: "yes" }, 'Invalid "connectend": expected boolean, got yes'],
    [{ valuesbaractive: 1 }, 'Invalid "valuesbar": expected boolean, got 1'],
    [
      { adaptivestate: { conditions: {} } },
      "adaptivestate.conditions must be an array",
    ],
    [
      { adaptivestate: { conditions: [{ condition: "state" }] } },
      "Invalid adaptive state conditions",
    ],
  ])("refuses %j", (config, message) => {
    expect(() => read(config)).toThrow(new Error(message));
  });
});

describe("entities", () => {
  it.each<[string, object[], string]>([
    ["none", [], "You need to define at least one entity in 'entities'"],
    [
      "empty",
      [{ entity: TEST1 }, { entity: "" }],
      "You need to define Entity 2",
    ],
    [
      "wrong name",
      [{ entity: "Test 1" }],
      "Invalid format for Entity 1. Expected domain.object_id",
    ],
    [
      "twice the same",
      [{ entity: TEST1 }, { entity: TEST1 }],
      "Configured entities must be unique",
    ],
    [
      "several types",
      [{ entity: TEST1 }, { entity: TIME_MIN }],
      "All configured entities must use compatible domains",
    ],
    [
      "unknown type",
      [{ entity: "light.lamp" }],
      "Unexpected 'entity_light.lamp' domain",
    ],
  ])("refuses: %s", (_name, entities, message) => {
    expect(() => read({ entities })).toThrow(new Error(message));
  });

  it("accepts number with input_number", () => {
    expect(
      read({ entities: [{ entity: TEST1 }, { entity: NUMBER_MIN }] })
        .entityCount
    ).toBe(2);
  });

  it("colors the bar up to a single handle, or between several ones", () => {
    expect(read({ entities: [{ entity: TEST1 }] }).connect).toEqual([
      true,
      false,
    ]);
    expect(read({}).connect).toEqual([false, true, false]);
    expect(read({ reference: { entity: REF } }).connect).toEqual([
      false,
      true,
      false,
      false,
      false,
    ]);
    // One more for the bubble of the reference
    expect(read({ reference: { entity: REF, bubble: true } }).connect).toEqual([
      false,
      true,
      false,
      false,
      false,
      false,
    ]);
    const chosen = [
      { entity: TEST1, connectprevious: true },
      { entity: TEST2, connectprevious: false },
    ];
    expect(read({ entities: chosen, connectend: true }).connect).toEqual([
      true,
      false,
      true,
    ]);
  });
});

describe("reference", () => {
  it.each<[string, string, string]>([
    [TEST1, TIME_MIN, "number or input_number"],
    [TIME_MIN, REF, "input_datetime"],
    [COVER, REF, "cover"],
  ])(
    "has the same type as the entities: %s with %s",
    (entity, reference, expected) => {
      expect(() =>
        read({ entities: [{ entity }], reference: { entity: reference } })
      ).toThrow(
        new Error(
          `Reference entity must use compatible domains. Expected: ${expected}`
        )
      );
    }
  );

  it("refuses a wrong name", () => {
    expect(() => read({ reference: { entity: "Ref" } })).toThrow(
      new Error(
        "Invalid format for reference entity. Expected domain.object_id"
      )
    );
  });

  it("refuses two values bars", () => {
    expect(() =>
      read({
        valuesbaractive: true,
        reference: { entity: REF, valuesbar: true },
      })
    ).toThrow(
      new Error("Cannot use both entity values bar and reference values bar")
    );
  });

  it("has a large text only with its values bar", () => {
    const large = (valuesbar: boolean) =>
      read({ reference: { entity: REF, valuesbar, valuesbartextlarge: true } })
        .hasReferenceValuesBarTextLarge;
    expect(large(true)).toBe(true);
    expect(large(false)).toBe(false);
  });

  it("shows nothing without entity", () => {
    const config = read({ reference: { bubble: true, valuesbar: true } });
    expect([
      config.hasReference,
      config.hasReferenceBubble,
      config.hasReferenceValuesBar,
    ]).toEqual([false, false, false]);
    expect(() => config.referenceEntity).toThrow(
      "Reference entity is not defined in config"
    );
  });
});

describe("old options", () => {
  const old = { entities: undefined, entity_min: TEST1, entity_max: TEST2 };
  const texts = (config: object) =>
    read(config).config.entities!.map(({ entity, text }) => [entity, text]);

  it("become entities and texts", () => {
    const config = read({
      ...old,
      valuesbar: { mintext: "Min", maxtext: "Max" },
    });
    expect(
      config.config.entities!.map(({ entity, text }) => [entity, text])
    ).toEqual([
      [TEST1, "Min"],
      [TEST2, "Max"],
    ]);
    expect(config.showTextValuesBar).toBe(true);
    expect(config.showTextBubbles).toBe(false);
    expect(config.config).not.toHaveProperty("entity_min");
    expect(config.config.valuesbar).not.toHaveProperty("mintext");
  });

  it("take the text of the values bar first, then the one of the bubbles", () => {
    expect(
      texts({
        ...old,
        valuesbar: { mintext: "A" },
        bubbles: { mintext: "B", maxtext: "C" },
      })
    ).toEqual([
      [TEST1, "A"],
      [TEST2, "C"],
    ]);
  });

  it("can give the texts of new entities", () => {
    expect(texts({ bubbles: { mintext: "Min" } })).toEqual([
      [TEST1, "Min"],
      [TEST2, ""],
    ]);
  });

  it.each<[object, string]>([
    [
      { entities: undefined, entity_min: TEST1 },
      "Cannot use 'entity_min' without 'entity_max'",
    ],
    [
      { entities: undefined, entity_max: TEST1 },
      "Cannot use 'entity_max' without 'entity_min'",
    ],
    [
      { entity_min: TEST1, entity_max: TEST3 },
      "Cannot use both 'entity_min/entity_max' and 'entities'",
    ],
    [
      {
        entities: [{ entity: TEST1 }, { entity: TEST2, text: "A" }],
        valuesbar: { maxtext: "B" },
      },
      "Cannot use both legacy 'mintext/maxtext' and 'entities[].text'",
    ],
  ])("refuses %j", (config, message) => {
    expect(() => read(config)).toThrow(new Error(message));
  });
});

it("knows when an entity or the reference changed", () => {
  const ha = new FakeHomeAssistant();
  const config = read({ reference: { entity: REF } });
  expect(config.entitiesExist()).toBe(false);
  config.update(ha.hass);
  expect(config.entitiesExist()).toBe(true);
  expect(config.entitiesIsUpdated()).toBe(true);
  config.entitiesSetBaseline();
  expect(config.entitiesIsUpdated()).toBe(false);
  for (const entity of [TEST2, REF]) {
    ha.set(entity, 50);
    config.update(ha.hass);
    expect(config.entitiesIsUpdated(), entity).toBe(true);
    config.entitiesSetBaseline();
  }
  config.reset();
  expect(config.entitiesIsUpdated()).toBe(true);
});
