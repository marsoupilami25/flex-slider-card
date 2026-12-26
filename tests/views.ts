// The views of the manual tests (manual/config/dashboards/views), for the
// automatic tests.

import { parse } from "yaml";
import type { FlexSliderCardConfig } from "../src/config/flex-slider-card-config-type";

/** A card, a section or a view, as in the YAML files. */
export interface Item {
  type?: string;
  heading?: string;
  heading_style?: string;
  theme?: string;
  cards?: Item[];
  sections?: Item[];
}

export interface View {
  /** Name of the file. */
  name: string;
  kind: "sections" | "masonry";
  content: Item;
  cards: FlexSliderCardConfig[];
}

const files = import.meta.glob<string>(
  "./manual/config/dashboards/views/*.yml",
  {
    query: "?raw",
    import: "default",
    eager: true,
  }
);

export function isFlexSliderCard(
  item: Item
): item is Item & FlexSliderCardConfig {
  return item.type === "custom:flex-slider-card";
}

function cardsOf(item: Item): FlexSliderCardConfig[] {
  if (isFlexSliderCard(item)) {
    return [item];
  }
  return [...(item.sections ?? []), ...(item.cards ?? [])].flatMap(cardsOf);
}

export const views: View[] = Object.entries(files).map(([path, text]) => {
  const content = parse(text) as Item;
  return {
    name: path.split("/").at(-1)!,
    kind: content.type === "sections" ? "sections" : "masonry",
    content,
    cards: cardsOf(content),
  };
});
