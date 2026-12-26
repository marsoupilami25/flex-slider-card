// The time conditions: hours, ranges over midnight, days and time zones.

import type { HomeAssistant } from "custom-card-helpers";
import {
  checkTimeInRange,
  isValidTimeString,
} from "../../src/frontend/datetime/check_time";
import type { WeekdayShort } from "../../src/frontend/datetime/weekday";
import { FakeHomeAssistant } from "../fakes";

/** Home Assistant is in Paris; `time_zone` is the choice in the user profile. */
function hassWith(time_zone?: "local" | "server"): HomeAssistant {
  const { hass } = new FakeHomeAssistant();
  return {
    ...hass,
    locale: { ...hass.locale, time_zone },
  } as unknown as HomeAssistant;
}

const server = hassWith("server");

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] }); // not Intl, which gives the time zone
});
afterEach(() => {
  vi.useRealTimers();
});

/** In winter, Paris is one hour ahead of UTC. 2026-01-15 is a Thursday. */
function atParis(time: string, day = "2026-01-15"): void {
  vi.setSystemTime(new Date(`${day}T${time}+01:00`));
}

describe("isValidTimeString", () => {
  it.each(["00:00", "23:59", "23:59:59", "8:05"])("accepts %s", (time) => {
    expect(isValidTimeString(time)).toBe(true);
  });

  it.each([
    "",
    " ",
    "8",
    "24:00",
    "12:60",
    "12:00:60",
    "1:2:3:4",
    "8:00 AM",
    "-1:00",
    "12:",
    "ab:cd",
  ])("refuses '%s'", (time) => {
    expect(isValidTimeString(time)).toBe(false);
  });
});

describe("hours", () => {
  it.each<[string, { after?: string; before?: string }, boolean]>([
    ["07:59:59", { after: "08:00" }, false],
    ["08:00:00", { after: "08:00" }, true],
    ["23:59:59", { after: "08:00" }, true],
    ["08:00:00", { before: "08:00" }, true],
    ["08:00:01", { before: "08:00" }, false],
    ["00:00:00", { before: "08:00" }, true],
    ["08:00:29", { after: "08:00:30" }, false],
    ["08:00:30", { after: "08:00:30" }, true],
    ["12:00:00", { after: "08:00", before: "20:00" }, true],
    ["08:00:00", { after: "08:00", before: "20:00" }, true],
    ["20:00:00", { after: "08:00", before: "20:00" }, true],
    ["20:00:01", { after: "08:00", before: "20:00" }, false],
    ["07:59:59", { after: "08:00", before: "20:00" }, false],
    // Over midnight
    ["21:59:59", { after: "22:00", before: "06:00" }, false],
    ["22:00:00", { after: "22:00", before: "06:00" }, true],
    ["23:59:59", { after: "22:00", before: "06:00" }, true],
    ["00:00:00", { after: "22:00", before: "06:00" }, true],
    ["06:00:00", { after: "22:00", before: "06:00" }, true],
    ["06:00:01", { after: "22:00", before: "06:00" }, false],
    ["12:00:00", { after: "22:00", before: "06:00" }, false],
    ["12:00:00", {}, true],
  ])("at %s, %j: %s", (time, range, expected) => {
    atParis(time);
    expect(checkTimeInRange(server, range)).toBe(expected);
  });
});

describe("days", () => {
  it.each<[string, WeekdayShort]>([
    ["2026-01-12", "mon"],
    ["2026-01-13", "tue"],
    ["2026-01-14", "wed"],
    ["2026-01-15", "thu"],
    ["2026-01-16", "fri"],
    ["2026-01-17", "sat"],
    ["2026-01-18", "sun"],
  ])("%s is %s", (date, day) => {
    atParis("12:00:00", date);
    const all: WeekdayShort[] = [
      "mon",
      "tue",
      "wed",
      "thu",
      "fri",
      "sat",
      "sun",
    ];
    expect(
      all.filter((weekday) => checkTimeInRange(server, { weekdays: [weekday] }))
    ).toEqual([day]);
  });

  it("accepts any day with an empty list", () => {
    atParis("12:00:00");
    expect(checkTimeInRange(server, { weekdays: [] })).toBe(true);
  });

  it("needs the day and the hour", () => {
    atParis("12:00:00");
    expect(
      checkTimeInRange(server, { after: "08:00", weekdays: ["thu"] })
    ).toBe(true);
    expect(
      checkTimeInRange(server, { after: "13:00", weekdays: ["thu"] })
    ).toBe(false);
    expect(
      checkTimeInRange(server, { after: "08:00", weekdays: ["fri"] })
    ).toBe(false);
  });

  it("uses the current day after midnight in a range over midnight", () => {
    atParis("01:00:00", "2026-01-16");
    const range = { after: "22:00", before: "06:00" };
    expect(checkTimeInRange(server, { ...range, weekdays: ["fri"] })).toBe(
      true
    );
    expect(checkTimeInRange(server, { ...range, weekdays: ["thu"] })).toBe(
      false
    );
  });
});

describe("time zones", () => {
  beforeEach(() => {
    // The browser is in Tokyo, eight hours ahead of Paris in winter
    const { resolvedOptions } = Intl.DateTimeFormat.prototype;
    vi.spyOn(
      Intl.DateTimeFormat.prototype,
      "resolvedOptions"
    ).mockImplementation(function (this: Intl.DateTimeFormat) {
      return { ...resolvedOptions.call(this), timeZone: "Asia/Tokyo" };
    });
    atParis("20:00:00"); // Friday, 04:00 in Tokyo
  });

  it("uses the time of Home Assistant if the user chose it", () => {
    expect(
      checkTimeInRange(server, {
        after: "19:30",
        before: "20:30",
        weekdays: ["thu"],
      })
    ).toBe(true);
  });

  it.each(["local", undefined] as const)(
    "uses the time of the browser otherwise: %s",
    (choice) => {
      const hass = hassWith(choice);
      expect(
        checkTimeInRange(hass, {
          after: "03:30",
          before: "04:30",
          weekdays: ["fri"],
        })
      ).toBe(true);
      expect(checkTimeInRange(hass, { after: "19:30", before: "20:30" })).toBe(
        false
      );
    }
  );

  it("follows the summer time", () => {
    vi.setSystemTime(new Date("2026-07-15T18:00:00Z")); // 20:00 in Paris
    expect(checkTimeInRange(server, { after: "19:59", before: "20:01" })).toBe(
      true
    );
  });
});
