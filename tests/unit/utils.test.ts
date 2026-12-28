// Values, times and entities.

import { FlexSliderCardEntity } from "../../src/flex-slider-card-entity";
import { minutesToTime, timeToMinutes } from "../../src/utils/utils";
import {
  getEntityType,
  isValidEntityId,
} from "../../src/utils/entity-management";
import { COVER, FakeHomeAssistant, TEST1, TIME_MIN } from "../fakes";

it.each<[number, string]>([
  [0, "00:00"],
  [65, "01:05"],
  [65.6, "01:06"],
  [1439, "23:59"],
  [-5, "00:00"],
  [1440, "23:59"],
])("minutesToTime: %d is %s", (minutes, time) => {
  expect(minutesToTime(minutes)).toBe(time);
});

it.each<[string, number]>([
  ["00:00", 0],
  ["08:30:00", 510],
  ["23:59:59", 1439],
])("timeToMinutes: %s is %i", (time, minutes) => {
  expect(timeToMinutes(time)).toBe(minutes);
});

it.each<[unknown, boolean]>([
  ["input_number.test_1", true],
  ["number", false],
  ["a.b.c", false],
  ["Number.Test", false],
  ["number.", false],
  [5, false],
  [undefined, false],
])("isValidEntityId: %s is %s", (id, expected) => {
  expect(isValidEntityId(id)).toBe(expected);
});

it("getEntityType", () => {
  expect(
    ["number.a", "input_number.a", "input_datetime.a", "cover.a"].map(
      getEntityType
    )
  ).toEqual(["number", "number", "time", "cover"]);
  expect(() => getEntityType("light.a")).toThrow(
    "Unexpected 'entity_light.a' domain"
  );
});

describe("entity", () => {
  it.each<[string, number, string]>([
    [TEST1, 19, "19.0"],
    [TIME_MIN, 480, "08:00"],
    [COVER, 60, "60.0"],
  ])("reads and writes %s", (id, value, shown) => {
    const entity = new FlexSliderCardEntity(id, "Text");
    entity.update(new FakeHomeAssistant().hass);
    expect(entity.sliderValue).toBe(value);
    expect(entity.toText(value, 1)).toBe(`Text: ${shown}`);
    expect(entity.toText(value, 1, "%", false)).toBe(`${shown}%`);
  });

  it("cannot be read or changed without Home Assistant", async () => {
    const entity = new FlexSliderCardEntity(TEST1);
    expect(() => entity.sliderValue).toThrow(`Entity '${TEST1}' not found`);
    await expect(entity.setSliderValue(5)).rejects.toThrow(
      "Hass callService not initialized"
    );
  });

  // Home Assistant gives no attribute to an unavailable entity
  it.each<[string, number]>([
    [TEST1, 19],
    [TIME_MIN, 480],
    [COVER, 60],
  ])("keeps the last value of %s while it is unavailable", (id, value) => {
    const ha = new FakeHomeAssistant();
    const entity = new FlexSliderCardEntity(id, "Text");
    entity.update(ha.hass);
    expect(entity.isAvailable()).toBe(true);
    entity.setBaseline();
    expect(entity.isUpdated()).toBe(false);

    ha.set(id, "unavailable", {});
    entity.update(ha.hass);
    expect(entity.isAvailable()).toBe(false);
    expect(entity.sliderValue).toBe(value);
    expect(entity.toText(value, 1, "%")).toBe("Text: N/A");
    expect(entity.toText(value, 1, "%", false)).toBe("N/A");
    expect(entity.isUpdated()).toBe(true);
    entity.setBaseline();
    expect(entity.isUpdated()).toBe(false);
  });

  it.each([TEST1, TIME_MIN, COVER])(
    "has no value for %s when it was never available",
    (id) => {
      const ha = new FakeHomeAssistant();
      ha.set(id, "unavailable", {});
      const entity = new FlexSliderCardEntity(id);
      entity.update(ha.hass);
      expect(entity.sliderValue).toBeUndefined();
      expect(entity.isUpdated()).toBe(true);
      entity.setBaseline();
      expect(entity.isUpdated()).toBe(false);
    }
  );

  it("sends a whole position to a cover", async () => {
    const ha = new FakeHomeAssistant();
    const entity = new FlexSliderCardEntity(COVER);
    entity.update(ha.hass);
    await entity.setSliderValue(42.6);
    expect(ha.calls).toEqual([
      {
        service: "cover.set_cover_position",
        entity: COVER,
        data: { position: 43 },
      },
    ]);
  });
});
