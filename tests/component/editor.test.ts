// The visual editor: what it shows, and the configuration that it sends.

import type { FlexSliderCardConfig } from "../../src/config/flex-slider-card-config-type";
import { FlexSliderCard } from "../../src/flex-slider-card";
import { flexSliderCardConfigLabels } from "../../src/config/flex-slider-card-config-labels";
import {
  all,
  one,
  settle,
  text,
  type Config,
  type StandInForm,
} from "./harness";
import {
  COVER,
  FakeHomeAssistant,
  REF,
  TEST1,
  TEST2,
  TIME_MIN,
} from "../fakes";

interface Editor {
  editor: HTMLElement;
  /** The configurations sent to Home Assistant. */
  sent: FlexSliderCardConfig[];
}

/** The editor in a page. As in Home Assistant, it gets back each configuration that it sends. */
async function openEditor(config: Config): Promise<Editor> {
  const editor = await FlexSliderCard.getConfigElement();
  const element = editor as unknown as HTMLElement;
  const sent: FlexSliderCardConfig[] = [];
  element.addEventListener("config-changed", (event) => {
    const next = (event as CustomEvent<{ config: FlexSliderCardConfig }>).detail
      .config;
    sent.push(next);
    if (sent.length < 20) {
      editor.setConfig(next);
    }
  });
  editor.hass = new FakeHomeAssistant().hass;
  editor.setConfig({ type: "custom:flex-slider-card", ...config });
  document.body.replaceChildren(element);
  await settle();
  return { editor: element, sent };
}

const forms = (editor: Element): StandInForm[] =>
  all<StandInForm>(editor, "ha-form");

async function click(
  editor: Element,
  selector: string,
  label?: string
): Promise<void> {
  const button = all<HTMLButtonElement>(editor, selector).find(
    (item) => !label || text(item).startsWith(label)
  );
  if (!button) {
    throw new Error(`No ${selector} ${label ?? ""}`);
  }
  button.click();
  await settle();
}

const two: Config = {
  entities: [{ entity: TEST1 }, { entity: TEST2, text: "Max" }],
};

describe("tab Config", () => {
  it("shows the configuration, with a label on each field", async () => {
    const { editor, sent } = await openEditor({
      ...two,
      name: "Heating",
      format: "compact",
    });
    const [form] = forms(editor);
    expect(form.data).toMatchObject({ name: "Heating", format: "compact" });
    for (const name of [
      "name",
      "format",
      "orientation",
      "horizontalwidth",
      "min",
      "max",
      "step",
      "direction",
    ]) {
      const field = form.field(name);
      expect(field, name).toBeDefined();
      expect(form.computeLabel(field!), name).toBe(
        flexSliderCardConfigLabels[name]
      );
    }
    expect(sent).toEqual([]);
  });

  it("sends the changes, and keeps the rest", async () => {
    const { editor, sent } = await openEditor({ ...two, name: "Heating" });
    forms(editor)[0].change({ min: 5 });
    await settle();
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      name: "Heating",
      min: 5,
      entities: [{ entity: TEST1 }, { entity: TEST2, text: "Max" }],
    });
  });

  it.each(["valuesbar", "bubbles", "ticks", "reference"])(
    "shows the options of %s only when it is on",
    async (part) => {
      const off = await openEditor(two);
      expect(forms(off.editor)[0].field(part)).toBeUndefined();
      const on = await openEditor({ ...two, [`${part}active`]: true });
      expect(forms(on.editor)[0].field(part)).toBeDefined();
    }
  );

  it("lets the user choose the number of decimals only in manual mode", async () => {
    const auto = await openEditor({ ...two, ticksactive: true });
    expect(forms(auto.editor)[0].field("nbdigits")!.disabled).toBe(true);
    const manual = await openEditor({
      ...two,
      ticksactive: true,
      ticks: { digits: "manual" },
    });
    expect(forms(manual.editor)[0].field("nbdigits")!.disabled).toBe(false);
  });

  it("changes the fields with the orientation, and turns the values bars off in vertical mode", async () => {
    const { editor, sent } = await openEditor({
      ...two,
      valuesbaractive: true,
      bubblesactive: true,
    });
    const [form] = forms(editor);
    expect(form.field("verticalheight")).toBeUndefined();
    form.change({ orientation: "vertical" });
    await settle();
    expect(sent.at(-1)).toMatchObject({
      orientation: "vertical",
      valuesbaractive: false,
    });
    expect(form.field("horizontalwidth")).toBeUndefined();
    expect(form.field("verticalheight")!.selector.number.min).toBe(2);
    expect(form.field("verticallayout")).toBeDefined();
    expect(form.field("valuesbaractive")!.disabled).toBe(true);
  });

  it("does not allow both values bars", async () => {
    const { editor } = await openEditor({
      ...two,
      referenceactive: true,
      reference: { entity: REF, valuesbar: true },
    });
    expect(forms(editor)[0].field("valuesbaractive")!.disabled).toBe(true);
    expect(forms(editor)[0].field("valuesbartextlarge")).toBeDefined();
  });

  it("turns the large text off with the values bar of the reference", async () => {
    const { editor, sent } = await openEditor({
      ...two,
      referenceactive: true,
      reference: { entity: REF, valuesbar: true, valuesbartextlarge: true },
    });
    forms(editor)[0].change({
      reference: { entity: REF, valuesbar: false, valuesbartextlarge: true },
    });
    expect(sent[0].reference).toMatchObject({
      valuesbar: false,
      valuesbartextlarge: false,
    });
  });

  it.each<[string, string, string[]]>([
    ["number", TEST1, ["number", "input_number"]],
    ["time", TIME_MIN, ["input_datetime"]],
    ["cover", COVER, ["cover"]],
  ])(
    "offers a reference of the same type: %s",
    async (_name, entity, domain) => {
      const { editor } = await openEditor({
        entities: [{ entity }],
        referenceactive: true,
      });
      expect(forms(editor)[0].field("entity")!.selector.entity.domain).toEqual(
        domain
      );
    }
  );

  it("does not let the user change the range of times", async () => {
    const { editor } = await openEditor({ entities: [{ entity: TIME_MIN }] });
    expect(forms(editor)[0].field("min")!.disabled).toBe(true);
  });
});

describe("tab Entities", () => {
  it("shows one form per entity, which excludes the other ones", async () => {
    const { editor } = await openEditor(two);
    await click(editor, ".tab", "Entities (2)");
    const handles = all<StandInForm>(editor, ".handle-card ha-form");
    expect(handles.map((form) => form.data)).toEqual([
      { entity: TEST1, text: "" },
      { entity: TEST2, text: "Max" },
    ]);
    expect(handles[0].computeLabel({ name: "entity" })).toBe("Entity 1");
    expect(handles[1].computeLabel({ name: "text" })).toBe("Text 2");
    expect(
      handles[0].field("entity")!.selector.entity.exclude_entities
    ).toEqual([TEST2]);
    expect(
      handles.map((form) => form.field("connectprevious")!.default)
    ).toEqual([false, true]);
  });

  it("changes an entity", async () => {
    const { editor, sent } = await openEditor(two);
    await click(editor, ".tab", "Entities");
    all<StandInForm>(editor, ".handle-card ha-form")[0].change({
      text: "Min",
      connectprevious: true,
    });
    expect(sent[0].entities).toEqual([
      { entity: TEST1, text: "Min", connectprevious: true },
      { entity: TEST2, text: "Max" },
    ]);
  });

  it("adds an entity, and removes the last one", async () => {
    const { editor, sent } = await openEditor({
      entities: [{ entity: TEST1 }],
    });
    await click(editor, ".tab", "Entities (1)");
    const remove = one<HTMLButtonElement>(
      editor,
      "[aria-label='Remove last entity']"
    );
    expect(remove.disabled).toBe(true);
    await click(editor, "[aria-label='Add entity']");
    expect(sent.at(-1)!.entities).toEqual([
      { entity: TEST1, text: "" },
      { entity: "", text: "" },
    ]);
    expect(remove.disabled).toBe(false);
    await click(editor, "[aria-label='Remove last entity']");
    expect(sent.at(-1)!.entities).toEqual([{ entity: TEST1, text: "" }]);
  });

  it("offers handlesbehavior with several entities", async () => {
    const several = await openEditor(two);
    await click(several.editor, ".tab", "Entities");
    expect(
      forms(several.editor).some((form) => form.field("handlesbehavior"))
    ).toBe(true);
    const single = await openEditor({ entities: [{ entity: TEST1 }] });
    await click(single.editor, ".tab", "Entities");
    expect(
      forms(single.editor).some((form) => form.field("handlesbehavior"))
    ).toBe(false);
  });
});

describe("old configurations", () => {
  it("converts entity_min, entity_max and their texts", async () => {
    const { sent } = await openEditor({
      entity_min: TEST1,
      entity_max: TEST2,
      valuesbaractive: true,
      valuesbar: { mintext: "Min", maxtext: "Max" },
    });
    expect(sent).toHaveLength(1);
    expect(sent[0].entities).toEqual([
      { entity: TEST1, text: "Min" },
      { entity: TEST2, text: "Max" },
    ]);
    expect(sent[0].valuesbar).toEqual({ showtext: true });
    expect(sent[0]).not.toHaveProperty("entity_min");
    expect(sent[0]).not.toHaveProperty("entity_max");
  });

  it.each<[string, Config, string]>([
    [
      "entity_min alone",
      { entity_min: TEST1 },
      "Cannot use 'entity_min' without 'entity_max'",
    ],
    [
      "entity_max alone",
      { entity_max: TEST1 },
      "Cannot use 'entity_max' without 'entity_min'",
    ],
    [
      "both kinds of entities",
      { ...two, entity_min: TEST1, entity_max: TEST2 },
      "Cannot use both 'entity_min/entity_max' and 'entities'",
    ],
    [
      "both kinds of texts",
      { entities: [{ entity: TEST1, text: "A" }], bubbles: { mintext: "B" } },
      "Cannot use both legacy 'mintext/maxtext' and 'entities[].text'",
    ],
  ])("explains why it cannot convert: %s", async (_name, config, message) => {
    const { editor, sent } = await openEditor(config);
    expect(text(one(editor, ".error"))).toBe(
      `${message} in the editor configuration`
    );
    expect(sent).toEqual([]);
  });
});

it("opens the card given by the card picker", async () => {
  const { editor, sent } = await openEditor(FlexSliderCard.getStubConfig());
  expect(forms(editor)[0].data.name).toBe("Flex Slider");
  expect(sent).toEqual([]);
});

describe("adaptive state", () => {
  const adaptive: Config = { ...two, adaptivestateactive: true };
  const menu = (editor: Element, item: string) =>
    click(editor, ".add-menu-item", item);
  const action = async (editor: Element, name: string, index = 0) => {
    all(editor, ".icon-action-button")[index].click();
    await settle();
    await click(editor, ".action-menu button", name);
  };
  const conditions = ({ sent }: Editor) =>
    sent.at(-1)!.adaptivestate!.conditions;
  const panelForm = (editor: Element, index = 0) =>
    all<StandInForm>(
      editor,
      "flex-slider-card-condition-editor ha-form, .condition-content ha-form"
    )[index];

  it("shows its options only when it is on", async () => {
    const off = await openEditor(two);
    expect(all(off.editor, "flex-slider-card-condition-editor")).toHaveLength(
      0
    );
    const on = await openEditor(adaptive);
    expect(all(on.editor, "flex-slider-card-condition-editor")).toHaveLength(1);
  });

  it("changes editablewhenlinkedinactive, and keeps the conditions", async () => {
    const condition = { condition: "state" as const, entity: REF, state: "21" };
    const { editor, sent } = await openEditor({
      ...adaptive,
      adaptivestate: { conditions: [condition] },
    });
    forms(editor)
      .find((form) => form.field("editablewhenlinkedinactive"))!
      .change({ editablewhenlinkedinactive: true });
    expect(sent.at(-1)!.adaptivestate).toEqual({
      conditions: [condition],
      editablewhenlinkedinactive: true,
    });
  });

  it.each<[string, Record<string, unknown>]>([
    ["State", { condition: "state", entity: "", state: "" }],
    ["Numeric state", { condition: "numeric_state", entity: "", above: 0 }],
    ["Time", { condition: "time", after: "00:00" }],
    ["Screen", { condition: "screen", media_query: "(min-width: 768px)" }],
    ["View columns", { condition: "view_columns", min: 1 }],
    ["AND", { condition: "and", conditions: [] }],
    ["OR", { condition: "or", conditions: [] }],
    ["Not", { condition: "not", conditions: [] }],
  ])("adds a condition: %s", async (label, condition) => {
    const opened = await openEditor(adaptive);
    await menu(opened.editor, label);
    expect(conditions(opened)).toEqual([condition]);
    expect(text(one(opened.editor, ".condition-title"))).toBe(label);
  });

  it.each<[string, Record<string, unknown>, Record<string, unknown>]>([
    [
      "State",
      { entity: REF, attribute: "", invert: "true", state: "5" },
      { condition: "state", entity: REF, state_not: "5" },
    ],
    [
      "State",
      { entity: REF, invert: "false", state: "5" },
      { condition: "state", entity: REF, state: "5" },
    ],
    [
      "Numeric state",
      { entity: REF, above: "", below: 9 },
      { condition: "numeric_state", entity: REF, below: 9 },
    ],
    [
      "Time",
      { after: "", before: "10:00", weekdays: ["mon"] },
      { condition: "time", before: "10:00", weekdays: ["mon"] },
    ],
    [
      "Time",
      { before: "", weekdays: [] },
      { condition: "time", after: "00:00" },
    ],
    [
      "Screen",
      { breakpoints: ["mobile"] },
      {
        condition: "screen",
        media_query: "(min-width: 0px) and (max-width: 767px)",
      },
    ],
    [
      "View columns",
      { min: "", max: 3 },
      { condition: "view_columns", max: 3 },
    ],
  ])(
    "changes a condition, without its empty fields: %s %o",
    async (label, changes, expected) => {
      const opened = await openEditor(adaptive);
      await menu(opened.editor, label);
      panelForm(opened.editor).change(changes);
      await settle();
      expect(conditions(opened)).toEqual([expected]);
    }
  );

  it("nests conditions", async () => {
    const opened = await openEditor(adaptive);
    await menu(opened.editor, "OR");
    const nested = one(opened.editor, ".nested-conditions");
    await click(nested, ".add-menu-item", "Time");
    expect(conditions(opened)).toEqual([
      { condition: "or", conditions: [{ condition: "time", after: "00:00" }] },
    ]);
  });

  it("duplicates, cuts, pastes and deletes a condition", async () => {
    const time = { condition: "time" as const, after: "00:00" };
    const columns = { condition: "view_columns" as const, min: 1 };
    const opened = await openEditor({
      ...adaptive,
      adaptivestate: { conditions: [time, columns] },
    });
    await action(opened.editor, "Duplicate");
    expect(conditions(opened)).toEqual([time, time, columns]);
    await action(opened.editor, "Cut", 2);
    expect(conditions(opened)).toEqual([time, time]);
    await menu(opened.editor, "Paste");
    expect(conditions(opened)).toEqual([time, time, columns]);
    await action(opened.editor, "Delete");
    expect(conditions(opened)).toEqual([time, columns]);
    const before = opened.sent.length;
    await action(opened.editor, "Copy");
    expect(opened.sent).toHaveLength(before);
  });

  it.each<[number, string]>([
    [10, "Condition passes"],
    [90, "Condition does not pass"],
  ])("tests a condition: above %i", async (above, result) => {
    const { editor } = await openEditor({
      ...adaptive,
      adaptivestate: {
        conditions: [{ condition: "numeric_state", entity: REF, above }],
      },
    });
    await action(editor, "Test");
    expect(text(one(editor, ".testing"))).toBe(result);
  });

  it("offers the attributes of the entity", async () => {
    const { editor } = await openEditor({
      ...adaptive,
      adaptivestate: {
        conditions: [
          {
            condition: "numeric_state",
            entity: COVER,
            attribute: "current_position",
            above: 5,
          },
        ],
      },
    });
    const { options } = panelForm(editor).field("attribute")!.selector.select;
    expect(options.map((option: { value: string }) => option.value)).toEqual([
      "current_position",
    ]);
  });
});
