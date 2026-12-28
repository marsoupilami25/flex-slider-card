// The user moves the handles.

import { commands, userEvent } from "vitest/browser";
import {
  center,
  drag,
  grab,
  mountCard,
  moveTo,
  pointAt,
  release,
  see,
  settle,
  sleep,
  type Config,
} from "./harness";
import {
  COVER,
  NUMBER_MAX,
  NUMBER_MIN,
  REF,
  TEST1,
  TEST2,
  TEST3,
  TIME_MAX,
  TIME_MIN,
} from "../fakes";
import { expectCalls } from "./checks";

const three: Config = {
  min: 10,
  max: 40,
  step: 1,
  entities: [{ entity: TEST1 }, { entity: TEST2 }, { entity: TEST3 }],
};

describe("service called", () => {
  it.each<[string, Config, number, string, string, Record<string, unknown>]>([
    [
      "input_number",
      { min: 10, max: 40, entities: [{ entity: TEST1 }, { entity: TEST2 }] },
      21,
      "input_number.set_value",
      TEST1,
      { value: 21 },
    ],
    [
      "number",
      {
        min: 10,
        max: 40,
        entities: [{ entity: NUMBER_MIN }, { entity: NUMBER_MAX }],
      },
      15,
      "number.set_value",
      NUMBER_MIN,
      { value: 15 },
    ],
    [
      "input_datetime",
      { step: 15, entities: [{ entity: TIME_MIN }, { entity: TIME_MAX }] },
      615,
      "input_datetime.set_datetime",
      TIME_MIN,
      { time: "10:15" },
    ],
    [
      "cover",
      { entities: [{ entity: COVER }] },
      30,
      "cover.set_cover_position",
      COVER,
      { position: 30 },
    ],
  ])("%s", async (_domain, config, target, service, entity, data) => {
    const { card, ha } = await mountCard(config);
    await drag(card, 0, target);
    expectCalls(ha, [service, entity, data]);
  });

  it("follows the step", async () => {
    const { card, ha } = await mountCard({
      min: 18,
      max: 30,
      step: 0.5,
      entities: [{ entity: TEST1 }],
    });
    await drag(card, 0, 22.6);
    expectCalls(ha, ["input_number.set_value", TEST1, { value: 22.5 }]);
  });

  it("rounds the position of a cover", async () => {
    const { card, ha } = await mountCard({
      step: 0.5,
      entities: [{ entity: COVER }],
    });
    await drag(card, 0, 30.5);
    expectCalls(ha, ["cover.set_cover_position", COVER, { position: 31 }]);
  });

  it.each<[string, Config]>([
    ["rtl", { direction: "rtl" }],
    ["vertical", { orientation: "vertical", verticalheight: 5 }],
    [
      "vertical rtl",
      { orientation: "vertical", verticalheight: 5, direction: "rtl" },
    ],
    ["compact", { format: "compact" }],
  ])("%s", async (_name, options) => {
    const { card, ha } = await mountCard({
      min: 10,
      max: 40,
      entities: [{ entity: TEST1 }],
      ...options,
    });
    await drag(card, 0, 30);
    expectCalls(ha, ["input_number.set_value", TEST1, { value: 30 }]);
  });

  it("moves with the keyboard", async () => {
    const { card, ha } = await mountCard({
      min: 10,
      max: 40,
      entities: [{ entity: TEST1 }],
    });
    see.handles(card)[0].focus();
    await userEvent.keyboard("{ArrowRight}");
    await settle(card);
    expectCalls(ha, ["input_number.set_value", TEST1, { value: 20 }]);
  });
});

describe("press", () => {
  it("calls the service only when the handle is released", async () => {
    const { card, ha } = await mountCard(three);
    await grab(card, 0);
    await moveTo(card, 21);
    expectCalls(ha);
    await release(card);
    expectCalls(ha, ["input_number.set_value", TEST1, { value: 21 }]);
  });

  it("ignores a move shorter than 180 ms, and puts the handle back", async () => {
    const { card, ha } = await mountCard({ ...three, valuesbaractive: true });
    await grab(card, 0, 0);
    const point = pointAt(card, 21);
    await commands.mouse("move", point.x, point.y);
    await commands.mouse("up");
    await settle(card);
    expectCalls(ha);
    expect(see.valuesBar(card)).toEqual(["19", "23", "26"]);
    expect(see.editing(card)).toEqual([]);
    await expect.poll(() => see.positions(card)).toEqual([19, 23, 26]);
  });

  it("does nothing when the handle does not move", async () => {
    const { card, ha } = await mountCard(three);
    await grab(card, 0);
    await release(card);
    expectCalls(ha);
  });

  it("does nothing on a click on the slider, outside the handles", async () => {
    const { card, ha } = await mountCard(three);
    await sleep(350);
    const point = pointAt(card, 35);
    await commands.mouse("move", point.x, point.y);
    await commands.mouse("down");
    await sleep(200);
    await release(card);
    expectCalls(ha);
    expect(see.positions(card)).toEqual([19, 23, 26]);
  });

  it("does not move the mark of the reference", async () => {
    const { card, ha } = await mountCard({
      ...three,
      reference: { entity: REF },
    });
    ha.set(REF, 35);
    await settle(card);
    await sleep(350);
    const point = pointAt(card, 35);
    await commands.mouse("move", point.x, point.y);
    await commands.mouse("down");
    await sleep(200);
    await moveTo(card, 30);
    await release(card);
    expectCalls(ha);
    expect(see.reference(card)).toBe(35);
  });

  it("moves a handle next to the reference", async () => {
    const { card, ha } = await mountCard({
      ...three,
      reference: { entity: REF },
    });
    await drag(card, 2, 32);
    expectCalls(ha, ["input_number.set_value", TEST3, { value: 32 }]);
    await expect.poll(() => see.reference(card)).toBe(21);
  });
});

describe("handlesbehavior", () => {
  it("fixed: the handle stops on the next one", async () => {
    const { card, ha } = await mountCard({
      ...three,
      handlesbehavior: "fixed",
    });
    await grab(card, 0);
    await moveTo(card, 28);
    expect(see.positions(card)).toEqual([23, 23, 26]);
    await release(card);
    expectCalls(ha, ["input_number.set_value", TEST1, { value: 23 }]);
  });

  it("fixed is the default one, and stops also on the previous handle", async () => {
    const { card, ha } = await mountCard(three);
    await drag(card, 2, 12);
    expectCalls(ha, ["input_number.set_value", TEST3, { value: 23 }]);
  });

  it("flexible: the handle pushes the next ones, and the entities stay in order", async () => {
    const { card, ha } = await mountCard({
      ...three,
      handlesbehavior: "flexible",
    });
    await grab(card, 0);
    await moveTo(card, 28);
    expect(see.positions(card)).toEqual([28, 28, 28]);
    await release(card);
    expectCalls(
      ha,
      ["input_number.set_value", TEST3, { value: 28 }],
      ["input_number.set_value", TEST2, { value: 28 }],
      ["input_number.set_value", TEST1, { value: 28 }]
    );
  });

  it("flexible: the last handle pushes the previous ones", async () => {
    const { card, ha } = await mountCard({
      ...three,
      handlesbehavior: "flexible",
    });
    await drag(card, 2, 15);
    expectCalls(
      ha,
      ["input_number.set_value", TEST1, { value: 15 }],
      ["input_number.set_value", TEST2, { value: 15 }],
      ["input_number.set_value", TEST3, { value: 15 }]
    );
  });

  it("unconstrained: the handle passes the others", async () => {
    const { card, ha } = await mountCard({
      ...three,
      handlesbehavior: "unconstrained",
    });
    await grab(card, 0);
    await moveTo(card, 30);
    expect(see.positions(card)).toEqual([30, 23, 26]);
    await release(card);
    expectCalls(ha, ["input_number.set_value", TEST1, { value: 30 }]);
  });
});

it("moves the handle to the mouse", async () => {
  const { card } = await mountCard(three);
  await grab(card, 2);
  await moveTo(card, 33);
  expect(center(see.handles(card)[2]).x).toBeCloseTo(pointAt(card, 33).x, 0);
  await release(card);
});
