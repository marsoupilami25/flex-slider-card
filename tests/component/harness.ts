// The bench of the component tests: the card in a page, with stand-ins for the
// elements that the frontend of Home Assistant gives it, and what a user sees
// and does.

import "../../src/flex-slider-card";
import { commands } from "vitest/browser";
import type { FlexSliderCard } from "../../src/flex-slider-card";
import type { FlexSliderCardConfig } from "../../src/config/flex-slider-card-config-type";
import { FakeHomeAssistant } from "../fakes";
import type { MouseAction } from "./mouse.mts";

declare module "vitest/browser" {
  interface BrowserCommands {
    mouse: (action: MouseAction, x?: number, y?: number) => Promise<void>;
  }
}

/****************************************************/
/* Elements of Home Assistant                       */
/****************************************************/

/** With the style of the real one (Home Assistant 2026.11). */
class StandInCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = `<style>
        :host { display: block; box-sizing: border-box; position: relative;
          background: var(--ha-card-background, var(--card-background-color, white));
          backdrop-filter: var(--ha-card-backdrop-filter, none);
          box-shadow: var(--ha-card-box-shadow, none);
          border: var(--ha-card-border-width, 1px) solid
            var(--ha-card-border-color, var(--divider-color, #e0e0e0));
          border-radius: var(--ha-card-border-radius, 12px);
          color: var(--primary-text-color); }
      </style><slot></slot>`;
  }
}

/** It keeps what the editor gives it. `change` is a change by the user: as ha-form, it sends all its data. */
export class StandInForm extends HTMLElement {
  declare data: Record<string, any>;
  declare schema: Record<string, any>[];
  declare computeLabel: (schema: Record<string, any>) => string | undefined;

  change(changes: Record<string, unknown>): void {
    this.dispatchEvent(
      new CustomEvent("value-changed", {
        detail: { value: { ...this.data, ...changes } },
        bubbles: true,
        composed: true,
      })
    );
  }

  /** The field `name`, also inside the groups of the form. */
  field(name: string): Record<string, any> | undefined {
    const find = (
      schemas: Record<string, any>[]
    ): Record<string, any> | undefined => {
      for (const schema of schemas) {
        const found = schema.name === name ? schema : find(schema.schema ?? []);
        if (found) {
          return found;
        }
      }
      return undefined;
    };
    return find(this.schema);
  }
}

customElements.define("ha-card", StandInCard);
customElements.define("ha-form", StandInForm);

/****************************************************/
/* The card in a page                               */
/****************************************************/

export type Config = Omit<FlexSliderCardConfig, "type"> & { type?: string };

export interface MountOptions {
  ha?: FakeHomeAssistant;
  /** The kind of view: Home Assistant asks the card its size in another way in each. */
  view?: "masonry" | "sections";
  width?: number;
}

export interface Mounted {
  ha: FakeHomeAssistant;
  card: FlexSliderCard;
  root: HTMLElement;
  /** The messages that the card asks Home Assistant to show. */
  notifications: string[];
}

const ROW = 56;
const ROW_GAP = 8;

/** A card, not in the page yet. */
export function createCard(
  config: Config,
  options: MountOptions = {}
): Mounted {
  const ha = options.ha ?? new FakeHomeAssistant();
  const view = options.view ?? "masonry";
  const root = document.createElement("div");
  root.style.width = `${options.width ?? 500}px`;
  const notifications: string[] = [];
  root.addEventListener("hass-notification", (event) => {
    notifications.push(
      (event as CustomEvent<{ message: string }>).detail.message
    );
  });

  const card = document.createElement("flex-slider-card") as FlexSliderCard;
  card.setConfig({ type: "custom:flex-slider-card", ...config });
  card.hass = ha.hass;
  ha.onChange = (hass) => {
    card.hass = hass;
  };
  if (view === "sections") {
    const rows = config.grid_options?.rows ?? card.getGridOptions().rows;
    card.getGridOptions();
    if (typeof rows === "number") {
      root.style.height = `${rows * (ROW + ROW_GAP) - ROW_GAP}px`;
    }
  } else {
    void card.getCardSize();
  }
  root.append(card);
  return { ha, card, root, notifications };
}

/** The card alone in the page. */
export async function mountCard(
  config: Config,
  options: MountOptions = {}
): Promise<Mounted> {
  const mounted = createCard(config, options);
  document.body.replaceChildren(mounted.root);
  await settle(mounted.root);
  return mounted;
}

/** Wait until the elements have rendered. */
export async function settle(root: Element = document.body): Promise<void> {
  for (let round = 0; round < 3; round += 1) {
    await Promise.all(
      all(root, "*").map(
        (element) =>
          (element as { updateComplete?: Promise<unknown> }).updateComplete
      )
    );
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/****************************************************/
/* What the page contains                           */
/****************************************************/

/** Every element matching `selector`, through the shadow roots. */
export function all<T extends Element = HTMLElement>(
  root: Element | ShadowRoot,
  selector: string
): T[] {
  const found: Element[] = [];
  const visit = (node: Element | ShadowRoot): void => {
    if (node instanceof Element && node.shadowRoot) {
      visit(node.shadowRoot);
    }
    for (const child of node.children) {
      if (child.matches(selector)) {
        found.push(child);
      }
      visit(child);
    }
  };
  visit(root);
  return found as T[];
}

export function one<T extends Element = HTMLElement>(
  root: Element | ShadowRoot,
  selector: string
): T {
  const found = all<T>(root, selector);
  if (found.length !== 1) {
    throw new Error(`${found.length} "${selector}" instead of 1`);
  }
  return found[0];
}

export function text(element: Element): string {
  return (element.textContent ?? "").replace(/\s+/g, " ").trim();
}

function opacity(element: Element): number {
  return Number(getComputedStyle(element).opacity);
}

/** The bubble of the reference has a handle of its own, hidden. */
export const REFERENCE_MARK =
  ".display-reference-origin:not(.reference-bubble-origin) .noUi-handle";

/** What a user sees of a card. */
export const see = {
  /** The message shown in place of the card. */
  message: (card: Element): string | undefined => {
    const content = all(card, ".card-content")[0];
    return content && text(content);
  },
  title: (card: Element): string | undefined => {
    const title = all(card, ".title")[0];
    return title && text(title);
  },
  /** The handles that can be moved, in the order of the entities. */
  handles: (card: Element): HTMLElement[] =>
    all(
      card,
      ".noUi-origin:not(.ghost-max-origin):not(.display-reference-origin) .noUi-handle"
    ),
  /** The position of the handles on the slider, as values. */
  positions: (card: Element): number[] =>
    see.handles(card).map((handle) => valueAt(card, center(handle))),
  /** The position of the mark of the reference, as a value. */
  reference: (card: Element): number =>
    valueAt(card, center(one(card, REFERENCE_MARK))),
  bubbles: (card: Element): string[] =>
    all(card, ".noUi-origin:not(.display-reference-origin) .noUi-tooltip")
      .filter((bubble) => opacity(bubble) > 0)
      .map(text),
  referenceBubble: (card: Element): string | undefined => {
    const bubble = all(card, ".display-reference-origin .noUi-tooltip")[0];
    return bubble && opacity(bubble) > 0 ? text(bubble) : undefined;
  },
  /** The values bar, from left to right. */
  valuesBar: (card: Element): string[] =>
    all(card, ".valuesbar > span").map(text),
  /** The value being changed, highlighted in the values bar. */
  editing: (card: Element): string[] =>
    all(card, ".valuesbar .editing").map(text),
  /** The labels of the ticks, from the lowest value to the highest. */
  labels: (card: Element): string[] => all(card, ".noUi-value").map(text),
  smallTicks: (card: Element): number =>
    all(card, ".noUi-marker-normal").length,
  /** The dot of the adaptive state. */
  led: (card: Element): "on" | "off" | undefined => {
    const led = all(card, ".adaptive-state-led")[0];
    return led && (led.classList.contains("is-on") ? "on" : "off");
  },
  /** The filled parts of the slider, as [from, to] values. */
  filled: (card: Element): [number, number][] =>
    all(card, ".noUi-connect").map((part) => {
      const box = part.getBoundingClientRect();
      const ends = [
        valueAt(card, { x: box.left, y: box.top }),
        valueAt(card, { x: box.right, y: box.bottom }),
      ].sort((a, b) => a - b);
      return ends as [number, number];
    }),
};

/****************************************************/
/* What a user does                                 */
/****************************************************/

interface Point {
  x: number;
  y: number;
}

export function center(element: Element): Point {
  const box = element.getBoundingClientRect();
  return { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 };
}

function scale(card: Element): {
  box: DOMRect;
  min: number;
  max: number;
  vertical: boolean;
  reversed: boolean;
} {
  const slider = one(card, ".slider");
  const { range } = (
    slider as unknown as {
      noUiSlider: { options: { range: { min: number; max: number } } };
    }
  ).noUiSlider.options;
  return {
    box: one(slider, ".noUi-base").getBoundingClientRect(),
    min: range.min,
    max: range.max,
    vertical: slider.classList.contains("noUi-vertical"),
    reversed: slider.classList.contains("noUi-rtl"),
  };
}

/** The value of the slider at a point of the page, rounded to 0.1. */
function valueAt(card: Element, point: Point): number {
  const { box, min, max, vertical, reversed } = scale(card);
  const ratio = vertical
    ? (point.y - box.top) / box.height
    : (point.x - box.left) / box.width;
  return (
    Math.round((min + (reversed ? 1 - ratio : ratio) * (max - min)) * 10) / 10
  );
}

/** The point of the page at a value of the slider. */
export function pointAt(card: Element, value: number): Point {
  const { box, min, max, vertical, reversed } = scale(card);
  const ratio = reversed
    ? (max - value) / (max - min)
    : (value - min) / (max - min);
  return vertical
    ? { x: (box.left + box.right) / 2, y: box.top + ratio * box.height }
    : { x: box.left + ratio * box.width, y: (box.top + box.bottom) / 2 };
}

/** The card ignores a press shorter than 180 ms. */
export const LONG_PRESS = 200;

/** Press on a handle, and wait until the card takes it as a real press. */
export async function grab(
  card: Element,
  handle: number,
  wait = LONG_PRESS
): Promise<void> {
  // noUiSlider ignores the mouse while it moves the handles to new values (300 ms)
  while (all(card, ".noUi-state-tap").length > 0) {
    await sleep(20);
  }
  const point = center(see.handles(card)[handle]);
  await commands.mouse("move", point.x, point.y);
  await commands.mouse("down");
  await sleep(wait);
}

/** Move the grabbed handle. */
export async function moveTo(card: Element, value: number): Promise<void> {
  const point = pointAt(card, value);
  await commands.mouse("move", point.x, point.y);
  await settle(card);
}

/** Release the handle, and wait for the service calls. */
export async function release(card: Element): Promise<void> {
  await commands.mouse("up");
  await settle(card);
}

export async function drag(
  card: Element,
  handle: number,
  value: number
): Promise<void> {
  await grab(card, handle);
  await moveTo(card, value);
  await release(card);
}

// A test that fails during a drag must not leave the button pressed
afterEach(async () => {
  await commands.mouse("up");
  document.body.replaceChildren();
});
