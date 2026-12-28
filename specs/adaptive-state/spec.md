# Adaptive state

## Overview

The card can look inactive, and be locked, depending on conditions: for example a
heating range that has no effect while the heating is off.

The scenarios are examples: they do not list every case. The text of the
requirement is the rule.

Names such as `adaptivestateactive` are options of the configuration of the card.

## Requirements

### Conditions

- **STATE-COND-1**: With `adaptivestateactive`, off by default, the card MUST be active
  when all its `conditions` are true, and inactive otherwise.
  - **STATE-COND-1-S1**: **When** at least one condition is false, **Then** the card is
    inactive.
  - **STATE-COND-1-S2**: **When** the user has not written any condition, **Then** the card
    is always active.
- **STATE-COND-2**: The conditions MUST be those of the Home Assistant cards: `state`,
  `numeric_state`, `time`, `screen`, `view_columns`, `and`, `or`, `not`.
- **STATE-COND-3**: The conditions MUST be checked again each time Home Assistant sends
  an update.
- **STATE-COND-4**: A `state` or `numeric_state` condition MUST have an `entity`.
  - **STATE-COND-4-S1**: **When** a `state` or `numeric_state` condition has no
    `entity`, **Then** the configuration is wrong, and the card shows an error message.
- **STATE-COND-5**: A `view_columns` condition MUST compare `min` and `max` with the number
  of columns that Home Assistant gives for a sections view, and follow its changes. In the
  other views, which give no number, it is true, as for the cards of Home Assistant.
  - **STATE-COND-5-S1**: **Given** a condition with `min: 2`, **When** the window becomes so
    narrow that the view has one column, **Then** the card becomes inactive.

### Look

- **STATE-LOOK-1**: An adaptive card MUST show a dot in its corner, in the success color
  of the theme when active.
- **STATE-LOOK-2**: When inactive, the card MUST use the disabled colors of the theme.
  - **STATE-LOOK-2-S1**: **When** a condition becomes false, **Then** the dot and the
    slider use the disabled colors of the theme.
- **STATE-LOOK-3**: An inactive card MUST still follow its entities.

### Lock

- **STATE-LOCK-1**: An inactive card MUST NOT let the user move the handles, unless
  `editablewhenlinkedinactive` is on.
  - **STATE-LOCK-1-S1**: **Given** the user is moving a handle, **When** the card becomes
    inactive, **Then** the handle no longer follows the user and goes back to its place,
    and no service is called.
  - **STATE-LOCK-1-S2**: **Given** `editablewhenlinkedinactive` is on, **When** the card
    is inactive, **Then** it looks inactive, and the user can move the handles.

## Known differences

- [#92](https://github.com/marsoupilami25/flex-slider-card/issues/92): a `state` or
  `numeric_state` condition without `entity` is accepted: the card checks the entity
  of the first handle.
