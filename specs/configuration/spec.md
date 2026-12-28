# Configuration

## Overview

The card is set up with the visual editor of Home Assistant or in YAML, and an
update does not break the existing dashboards.

The scenarios are examples: they do not list every case. The text of the
requirement is the rule.

## Requirements

### Visual editor

- **CFG-EDIT-1**: Every option MUST be available in the visual editor, the entities and
  the conditions included.
- **CFG-EDIT-2**: An option that has no effect MUST be hidden or disabled.
  - **CFG-EDIT-2-S1**: **When** the values bar, the bubbles, the ticks, the reference or
    the adaptive state is off, **Then** the editor does not show the options of this
    part.
  - **CFG-EDIT-2-S2**: **When** the card is vertical, **Then** the switch of the values
    bar is disabled.
- **CFG-EDIT-3**: For the reference, the editor MUST offer only entities of the same kind
  as the handles: numbers, times or covers.

### Errors

- **CFG-ERR-1**: A wrong configuration MUST show a message in the card that says what is
  wrong. The rest of the dashboard still works.
  - **CFG-ERR-1-S1**: **When** `min` is 50 and `max` is 40, **Then** the card shows that
    `min` cannot be greater than `max`.
  - **CFG-ERR-1-S2**: **When** the configuration has an option that the card does not
    know, **Then** the message names this option.

### Options of Home Assistant

- **CFG-HA-1**: The card MUST accept `disabled`, which Home Assistant reads on every card to
  hide it, and which other cards, such as Expander Card, give to the cards that they contain.

### Configurations of older versions

- **CFG-OLD-1**: The card MUST still accept the options of version 2: `entity_min`,
  `entity_max`, `mintext` and `maxtext`.
  - **CFG-OLD-1-S1**: **When** a dashboard has a card with `entity_min` and `entity_max`,
    **Then** the card shows two handles.
- **CFG-OLD-2**: The options of version 2 MUST NOT be mixed with those of version 3 that
  replace them: `entity_min` and `entity_max` with `entities`, `mintext` and `maxtext`
  with the `text` of an entity.
  - **CFG-OLD-2-S1**: **When** a card has both `entity_min` and `entities`, **Then** the
    card and the visual editor show an error message.
- **CFG-OLD-3**: The visual editor MUST convert the options of version 2 to `entities` when
  it opens.
- **CFG-OLD-4**: The options that only version 1 had MUST give an error message. The visual
  editor does not convert them: the user has to replace them.
  - **CFG-OLD-4-S1**: **When** a card written for version 1 has `valuesbar: true`, **Then**
    the message of the card names `valuesbar`.
