# Display

## Overview

The card shows its values in the way that suits the dashboard: large or compact,
horizontal or vertical, with more or fewer details around the slider.

The scenarios are examples: they do not list every case. The text of the
requirement is the rule.

Names such as `format` or `bubblesactive` are options of the configuration of the card.

## Requirements

### Formats

- **DISP-FORMAT-1**: The card MUST have two formats, `std` (default) and `compact`,
  with the same functions. `compact` takes less room.
  - **DISP-FORMAT-1-S1**: **When** `format` is `compact`, **Then** the card is lower,
    and can be narrower in a sections view.

### Direction

- **DISP-DIR-1**: The values of a horizontal slider, the default, MUST go up from left
  to right (default), or from right to left.
  - **DISP-DIR-1-S1**: **When** `direction` is `rtl`, **Then** the lowest value is on the
    right, also in the values bar.
- **DISP-DIR-2**: The values of a vertical slider MUST go up from top to bottom
  (default), or from bottom to top.
  - **DISP-DIR-2-S1**: **When** `direction` is `rtl`, **Then** the lowest value is at the
    bottom.
- **DISP-DIR-3**: `direction` MUST choose between the two: `ltr` (default) or `rtl`.

### Size

#### Width of a horizontal slider

- **DISP-WIDTH-1**: `horizontalwidth` MUST set the width of a horizontal slider, from
  10 to 100 % of the width of the card. The default is 90 %.
  - **DISP-WIDTH-1-S1**: **When** `horizontalwidth` is 40, **Then** the slider takes
    40 % of the width of the card, in the middle.

#### Height of a vertical slider

- **DISP-HEIGHT-1**: `verticalheight` MUST set the height of a vertical slider, in
  rows of the dashboard, in a masonry view and in a sections view.
  - **DISP-HEIGHT-1-S1**: **When** `verticalheight` is 3, **Then** the card is 3 rows
    high, in a masonry view and in a sections view.
- **DISP-HEIGHT-2**: `verticalheight` MUST go up to 12 rows. The default, also the
  minimum, is 2 rows in `std` and 1 row in `compact`.
- **DISP-HEIGHT-3**: The card MUST take the height of its slider. If the grid of a
  sections view sets the height of the card, the card keeps it, and the slider fills
  it by default.
  - **DISP-HEIGHT-3-S1**: **Given** a grid that gives 4 rows to the card, **When**
    `verticalheight` is 3, **Then** the card is 4 rows high, with a slider for 3 rows
    in the middle.

### Connections between the handles

A connection fills the slider between two points.

- **DISP-CONN-1**: `connectprevious`, for each entity, MUST fill the slider from the
  previous handle to its own. For the first handle, it fills it from the start of the
  slider.
  - **DISP-CONN-1-S1**: **Given** two handles, **When** `connectprevious` is on for the
    first one and off for the second one, **Then** the slider is filled from its start
    to the first handle only.
- **DISP-CONN-2**: `connectend` MUST fill the slider from the last handle to its end.
  - **DISP-CONN-2-S1**: **Given** two handles, **When** `connectend` is on, **Then** the
    slider is filled from the first handle to its end.
- **DISP-CONN-3**: By default, a single handle MUST be connected to the start of the
  slider, several handles are connected to each other, and `connectend` is off.
  - **DISP-CONN-3-S1**: **Given** two handles, **When** the card has neither
    `connectprevious` nor `connectend`, **Then** the slider is filled between them only.

### Values

#### Text of a value

- **DISP-TEXT-1**: The values bar and the bubbles MUST write a value in three parts, for
  example `Min: 19.5°C`: the text, the number, the unit.
  - **DISP-TEXT-1-S1**: **Given** an entity at 19 with the text `Min`, **When** the
    values bar has `showtext`, the unit `°C` and one decimal, **Then** it shows
    `Min: 19.0°C`.
  - **DISP-TEXT-1-S2**: **Given** the same entity and a `step` of 1, **When** the values
    bar has no options, **Then** it shows `19`.
- **DISP-TEXT-2**: The text, `Min`, is the `text` of the entity in the configuration. It
  MUST show only when `showtext` is on.
- **DISP-TEXT-3**: The number MUST have the decimals of `step`, or `nbdigits` decimals when
  `digits` is `manual`. A time is written `08:00`.
- **DISP-TEXT-4**: The unit, `°C`, MUST be the option `unit`, empty by default. The card
  does not take the unit of the entity.

#### Values bar

- **DISP-BAR-1**: With `valuesbaractive`, off by default, the card MUST show the
  [value](#text-of-a-value) of each handle in a bar under a horizontal slider.
  - **DISP-BAR-1-S1**: **When** the user moves a handle, **Then** its new value shows at
    once in the bar, and stands out until the release.
  - **DISP-BAR-1-S2**: **Given** `handlesbehavior` is `flexible`, **When** the user moves a
    handle that pushes another one, **Then** the values of both follow in the bar.
- **DISP-BAR-2**: A vertical card MUST NOT have a values bar.

#### Bubbles

- **DISP-BUB-1**: With `bubblesactive`, off by default, the card MUST show the
  [value](#text-of-a-value) of each handle in a bubble next to it.
- **DISP-BUB-2**: `showtext`, the unit and the decimals MUST be set apart for the bubbles
  and for the values bar.
- **DISP-BUB-3**: With `dragonly`, a bubble MUST show only while its handle moves.
  - **DISP-BUB-3-S1**: **Given** `dragonly` is on, **When** the user moves a handle,
    **Then** only the bubble of this handle shows, until the release.

#### Ticks

- **DISP-TICK-1**: With `ticksactive`, off by default, the card MUST show labeled ticks,
  evenly spread from `min` to `max`, and small ticks between them.
  - **DISP-TICK-1-S1**: **Given** a slider from 10 to 40, **When** it has 5 labeled
    ticks, with one decimal, and 4 small ones between them, **Then** the labels are
    10.0, 17.5, 25.0, 32.5 and 40.0.
- **DISP-TICK-2**: `majorticks` MUST set the number of labeled ticks, 4 by default, and
  `minorticks` the number of small ticks between two of them, 0 by default.
- **DISP-TICK-3**: The labels MUST have the decimals of `step`, or `nbdigits` decimals when
  `digits` is `manual`.

#### Sides of a vertical slider

- **DISP-SIDE-1**: In vertical mode, the bubbles MUST be on the left of the slider, and
  the labels of the ticks on the right. `verticallayout: mirrored` swaps them.
  - **DISP-SIDE-1-S1**: **When** `verticallayout` is `mirrored`, **Then** the bubbles are
    on the right, and the labels of the ticks on the left.

#### Values not in order

A minimum can be above its maximum when Home Assistant changes the entities.

- **DISP-WARN-1**: With `fixed` and `flexible`, the handles that are not in order, their
  bubbles and the filled part between them MUST have the warning color of the theme.
  - **DISP-WARN-1-S1**: **Given** `handlesbehavior` is `fixed`, **When** the handles are at
    19, 30 and 26, **Then** the last two have the warning color, and the first one keeps its
    usual color.
  - **DISP-WARN-1-S2**: **Given** `handlesbehavior` is `unconstrained`, **When** the handles
    are at 28 and 23, **Then** the card shows no warning: these handles may pass each other.
- **DISP-WARN-2**: The values bar MUST show the values of these handles in the warning color
  of the theme.

### Reference

- **DISP-REF-1**: With `referenceactive`, off by default, the card MUST show the value of
  one more entity, `reference.entity`, as a mark that the user cannot move: for example
  the temperature of the room next to its limits.
  - **DISP-REF-1-S1**: **When** the user tries to move the mark of the reference,
    **Then** nothing moves, and no service is called.
- **DISP-REF-2**: The value of the reference MUST also show in a bubble with
  `reference.bubble`, and in the values bar with `reference.valuesbar`. Both are off by
  default.
- **DISP-REF-3**: The values bar MUST show either the values of the handles, or the value of
  the reference, never both.
  - **DISP-REF-3-S1**: **When** `valuesbaractive` and `reference.valuesbar` are both on,
    **Then** the card shows an error message.
- **DISP-REF-4**: The value of the reference MUST be [written](#text-of-a-value) as the
  other values, with a text and a unit of its own. Its text shows as soon as it is set.
- **DISP-REF-5**: With `valuesbartextlarge`, off by default, the value of the reference
  MUST be written twice as large in the values bar.
  - **DISP-REF-5-S1**: **Given** a reference at 21, with the text `Room` and the unit
    `°C`, **When** `reference.valuesbar` and `valuesbartextlarge` are on, **Then** the
    values bar shows only `Room: 21°C`, twice as large as usual.
- **DISP-REF-6**: Close to a handle, the mark of the reference MUST be above the handle, and
  the bubble of the reference below those of the handles, whose values stay readable.
  - **DISP-REF-6-S1**: **Given** handles at 19 and 23 with their bubbles, **When** the
    reference is at 21, **Then** 19 and 23 can be read, and the bubble of the reference can
    be partly hidden.

### Theme and styles

- **DISP-STYLE-1**: The card MUST take its colors from the theme of Home Assistant.
- **DISP-STYLE-2**: card-mod MUST be able to change the styles of the slider and of the
  values bar. Their elements, `flex-slider-card-slider` and
  `flex-slider-card-valuesbar`, keep their names.
  - **DISP-STYLE-2-S1**: **When** `card_mod` gives a style for
    `flex-slider-card-slider`, **Then** the style applies inside the slider.
- **DISP-STYLE-3**: The card MUST accept `uix`, the options of
  [UIX](https://github.com/Lint-Free-Technology/uix). UIX reads them and applies the
  styles itself.

## Accepted limits

The user can avoid them:

- with `horizontalwidth: 100`, the first and the last tick labels go a few pixels
  beyond the card. A smaller width, such as the default 90, avoids it;
- in vertical mode, the first tick label can touch the title. In a sections view,
  give the card more rows than `verticalheight`. A height in percent is requested
  in [#80](https://github.com/marsoupilami25/flex-slider-card/issues/80).
