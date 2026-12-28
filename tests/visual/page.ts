// A view of the manual tests, laid out as in a dashboard of Home Assistant, with
// the colors of its theme. Only the headings and the cards of this project are
// shown: the others (explanations, list of entities...) are not ours to check.

import { parse } from "yaml";
import { inject } from "vitest";
import { page } from "vitest/browser";
import { all, createCard, settle, type Config } from "../component/harness";
import { FakeHomeAssistant } from "../fakes";
import { isFlexSliderCard, type Item, type View } from "../views";
import caule from "../manual/config/themes/caule.yaml?raw";

/** Width of a column: four columns in a window of about 1900 px, with the side bar. */
const COLUMN = 400;
const GAP = 8;
const ROW = 56;

/** The values of Home Assistant 2026.11, light. A theme replaces some of them. */
const DEFAULT_THEME: Record<string, string> = {
  "primary-color": "#009ac7",
  "primary-text-color": "#141414",
  "secondary-text-color": "#5e5e5e",
  "disabled-color": "#bdbdbd",
  "disabled-text-color": "#bdbdbd",
  "divider-color": "#0000001f",
  "card-background-color": "#ffffff",
  "primary-background-color": "#fafafa",
  "success-color": "#43a047",
  "warning-color": "#ffa600",
  "error-color": "#db4437",
};

const themes = parse(caule) as Record<string, Record<string, string>>;

/** Stands for the picture of the Glass theme, which is not in the repository. */
const PICTURE = "linear-gradient(135deg, #0a050b, #3f244c 50%, #120a15)";

/****************************************************/
/* Stand-ins for card-mod and UIX                   */
/****************************************************/

/** It adds the styles of the views: `element$` is the shadow root of an element of the card. */
class StandInCardMod extends HTMLElement {
  static applyToElement(
    card: HTMLElement,
    _type: string,
    options: { style: Record<string, string> }
  ): void {
    for (const [path, css] of Object.entries(options.style)) {
      const root = card.shadowRoot?.querySelector(
        path.replace(/\$$/, "")
      )?.shadowRoot;
      if (!path.endsWith("$") || !root) {
        throw new Error(
          `The stand-in for card-mod cannot apply the style of '${path}'`
        );
      }
      const style = document.createElement("style");
      style.textContent = css;
      root.append(style);
    }
  }
}

customElements.define("card-mod", StandInCardMod);

/** The card gives itself to card-mod. UIX reads the option on its own, so this does too. */
function applyUix(root: HTMLElement): void {
  for (const card of all(root, "flex-slider-card")) {
    const { config } = (card as unknown as { _config: { config: Config } })
      ._config;
    if (config.uix) {
      StandInCardMod.applyToElement(
        card,
        "card",
        config.uix as { style: Record<string, string> }
      );
    }
  }
}

beforeEach(() => {
  // Never compare with the fonts of another browser
  if (inject("noBrowser")) {
    throw new Error(inject("noBrowser"));
  }
});

/****************************************************/
/* Layout                                           */
/****************************************************/

function element(
  style: Partial<CSSStyleDeclaration>,
  ...children: Node[]
): HTMLElement {
  const result = document.createElement("div");
  Object.assign(result.style, style);
  result.append(...children);
  return result;
}

function heading(item: Item): HTMLElement {
  const title = item.heading_style !== "subtitle";
  const result = element({
    fontSize: title ? "16px" : "14px",
    fontWeight: title ? "500" : "400",
    padding: "4px",
  });
  result.textContent = item.heading ?? "";
  return result;
}

/** An element of a view, or nothing if the images do not show it. */
type Build = (item: Item) => { box: HTMLElement; size: number } | undefined;

/** As the grid of a section: 12 columns, and rows of 56 px. */
function section(items: Item[], ha: FakeHomeAssistant): HTMLElement {
  const grid = element({
    display: "grid",
    gridTemplateColumns: "repeat(12, minmax(0, 1fr))",
    gridAutoRows: "auto",
    gap: `${GAP}px`,
    width: `${COLUMN}px`,
  });
  for (const item of items) {
    if (item.type === "heading") {
      const box = heading(item);
      box.style.gridColumn = "1 / -1";
      grid.append(box);
    }
    if (!isFlexSliderCard(item)) {
      continue;
    }
    const { card } = createCard(item as Config, { ha });
    const own = card.getGridOptions();
    const asked = { ...own, ...item.grid_options };
    const limit = (value: number, min = 1, max = Infinity): number =>
      Math.max(min, Math.min(value, max));
    const columns =
      (asked.columns as unknown) === "full"
        ? 12
        : Math.min(
            12,
            limit(
              Number(asked.columns ?? 12),
              asked.min_columns,
              asked.max_columns
            )
          );
    const box = element({ gridColumn: `span ${columns}` }, card);
    if (typeof asked.rows === "number") {
      const rows = limit(asked.rows, asked.min_rows, asked.max_rows);
      box.style.gridRow = `span ${rows}`;
      box.style.height = `${rows * (ROW + GAP) - GAP}px`;
    }
    grid.append(box);
  }
  return grid;
}

/** As a masonry view: each element goes to the shortest column. */
function masonry(items: Item[], ha: FakeHomeAssistant): HTMLElement[] {
  const build: Build = (item) => {
    if (item.type === "heading") {
      return { box: heading(item), size: 1 };
    }
    if (isFlexSliderCard(item)) {
      const { card } = createCard(item as Config, { ha, view: "masonry" });
      return { box: element({}, card), size: card.getCardSize() as number };
    }
    const children = (item.cards ?? [])
      .map(build)
      .filter((child) => child !== undefined);
    if (children.length === 0) {
      return undefined;
    }
    return {
      box: element(
        { display: "flex", flexDirection: "column", gap: `${GAP}px` },
        ...children.map((child) => child.box)
      ),
      size: children.reduce((sum, child) => sum + child.size, 0),
    };
  };
  const columns = [0, 1, 2, 3].map(() => ({
    box: element({
      display: "flex",
      flexDirection: "column",
      gap: `${GAP}px`,
      width: `${COLUMN}px`,
    }),
    size: 0,
  }));
  for (const item of items) {
    const built = build(item);
    if (built) {
      const shortest = columns.reduce((best, column) =>
        column.size < best.size ? column : best
      );
      shortest.box.append(built.box);
      shortest.size += built.size;
    }
  }
  return columns.filter(({ size }) => size > 0).map(({ box }) => box);
}

/****************************************************/
/* Page                                             */
/****************************************************/

/** Show elements side by side, with a theme, and return what the image must show. */
export async function show(
  columns: HTMLElement[],
  theme?: string
): Promise<HTMLElement> {
  if (theme && !themes[theme]) {
    throw new Error(`Unknown theme: ${theme}`);
  }
  const values = { ...DEFAULT_THEME, ...(theme && themes[theme]) } as Record<
    string,
    string
  >;
  const root = element(
    {
      display: "flex",
      alignItems: "flex-start",
      gap: "32px",
      boxSizing: "border-box",
      width: "max-content",
      padding: "16px",
      background: values["lovelace-background"]
        ? PICTURE
        : "var(--primary-background-color)",
      color: "var(--primary-text-color)",
      font: "14px/1.6 Roboto, Noto, sans-serif",
    },
    ...columns
  );
  for (const [name, value] of Object.entries(values)) {
    root.style.setProperty(`--${name}`, String(value));
  }
  document.body.style.margin = "0";
  document.body.replaceChildren(root);
  await settle();
  applyUix(root);
  await document.fonts.ready;
  // The whole view must be visible to be in the image
  await page.viewport(
    Math.ceil(root.offsetWidth),
    Math.ceil(root.offsetHeight)
  );
  await settle();
  return root;
}

export async function showView({ kind, content }: View): Promise<HTMLElement> {
  const ha = new FakeHomeAssistant();
  const columns =
    kind === "sections"
      ? (content.sections ?? [])
          .filter(({ cards = [] }) => cards.some(isFlexSliderCard))
          .map(({ cards = [] }) => section(cards, ha))
      : masonry(content.cards ?? [], ha);
  return show(columns, content.theme);
}
