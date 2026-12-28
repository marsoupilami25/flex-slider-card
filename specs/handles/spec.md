# Handles

## Overview

One slider shows and changes the values of one or more entities. Each entity has
its handle.

The scenarios are examples: they do not list every case. The text of the
requirement is the rule.

Names such as `min` or `handlesbehavior` are options of the configuration of the card.

## Requirements

### Supported entities

- **HDL-ENT-1**: The card MUST accept `number`, `input_number`, time-only
  `input_datetime` and `cover` entities.
- **HDL-ENT-2**: All the entities of a card MUST be different and of the same kind.
  `number` and `input_number` are the same kind.
  - **HDL-ENT-2-S1**: **Given** a card with a `number` and an `input_number`,
    **When** it shows, **Then** it has two handles, each at the value of its entity.
  - **HDL-ENT-2-S2**: **Given** a card with an `input_number` and a `cover`,
    **When** it shows, **Then** it has an error message instead of the slider.

### Range and step

- **HDL-RANGE-1**: The slider MUST go from `min` to `max` and move by `step`. The
  defaults are 0, 100 and 1.
  - **HDL-RANGE-1-S1**: **Given** an entity whose value is above `max`, **When** the
    card shows, **Then** its handle is at the end of the slider, and the entity
    keeps its value.
- **HDL-RANGE-2**: Times MUST go from 00:00 to 23:59, whatever `min` and `max`. Their
  `step` is in whole minutes.
- **HDL-RANGE-3**: A cover MUST stay between 0 and 100, and receive whole positions.

### Change on release

- **HDL-MOVE-1**: The card MUST call the service of the entity when the user
  releases the handle, not during the move.
  - **HDL-MOVE-1-S1**: **Given** a handle at 19, **When** the user moves it to 21,
    then releases it, **Then** the entity is set to 21, once.
- **HDL-MOVE-2**: Only the entities whose value changes MUST be called.

### Protection against moves by mistake

On a phone, a finger that scrolls the page often touches a slider.

- **HDL-TOUCH-1**: The card MUST ignore a press shorter than 180 ms.
  - **HDL-TOUCH-1-S1**: **When** the user moves a handle and releases it in less than
    180 ms, **Then** the handle goes back to its place, and no service is called.
- **HDL-TOUCH-2**: The card MUST ignore a tap outside the handles.
- **HDL-TOUCH-3**: The card MUST leave to the page a gesture across the slider.
  - **HDL-TOUCH-3-S1**: **When** a finger moves up or down on a horizontal slider,
    **Then** the page scrolls.
  - **HDL-TOUCH-3-S2**: **When** a finger moves left or right on a vertical slider,
    **Then** the gesture is left to the page.

### Moving a handle past another one

- **HDL-PASS-1**: `handlesbehavior` MUST set what happens when the user moves a handle
  past another one: `fixed` (default) stops it, `flexible` pushes the other one,
  `unconstrained` lets it pass.
  - **HDL-PASS-1-S1**: **Given** `handlesbehavior` is `fixed`, **When** the user moves a
    handle past the next one, **Then** it stops at the value of the next one.
  - **HDL-PASS-1-S2**: **Given** `handlesbehavior` is `flexible`, **When** the user moves
    a handle past the next ones, **Then** they move with it, and all take the same value.
  - **HDL-PASS-1-S3**: **Given** `handlesbehavior` is `unconstrained`, **When** the user
    moves a handle past the next one, **Then** the next one does not move, and its entity
    does not change.

### Entities always in order

- **HDL-ORDER-1**: With `fixed` and `flexible`, the card MUST call the services one
  after the other, in an order that never makes the values cross, even for a moment.
  An automation that reads them never sees a minimum above its maximum.
  - **HDL-ORDER-1-S1**: **When** a `flexible` handle pushes the two next ones up to
    28, **Then** the highest entity is changed first, and the lowest last.

### Change refused by Home Assistant

- **HDL-REFUSE-1**: When Home Assistant refuses a change, the card MUST put the
  handles back at the values of the entities, and show the message of the error.
  - **HDL-REFUSE-1-S1**: **When** the service answers "Out of range", **Then** the
    handle goes back, and Home Assistant shows "Out of range".

### Changes made elsewhere

- **HDL-SYNC-1**: The handles MUST follow the entities.
- **HDL-SYNC-2**: During a move, nothing MUST move under the hand of the user. The
  card catches up on release.
  - **HDL-SYNC-2-S1**: **Given** a handle that the user holds, **When** Home
    Assistant changes its entity, **Then** the handle stays under the hand of the
    user until the release.

### Missing or unavailable entities

- **HDL-MISS-1**: The card MUST say when an entity does not exist, and show the
  slider once it is there.
  - **HDL-MISS-1-S1**: **When** an entity of the card does not exist, **Then** the
    card shows "Entities not found".
- **HDL-MISS-2**: The card MUST show `N/A` instead of the number and the unit of an entity
  that is unavailable, and lock its handle.
  - **HDL-MISS-2-S1**: **Given** two handles, the first one with the text `Min`, **When**
    its entity becomes unavailable, **Then** the values bar and its bubble show `Min: N/A`
    instead of `Min: 19.5°C`, and the user can move the second handle only.
- **HDL-MISS-3**: The card MUST NOT change an entity that is unavailable, even when the
  user moves another handle.

## Known differences

The card does not do yet what this spec says:

- [#70](https://github.com/marsoupilami25/flex-slider-card/issues/70): an entity
  that changes during the move of another one gets its old value back;
- [#71](https://github.com/marsoupilami25/flex-slider-card/issues/71): an
  unavailable entity can be changed, and is shown as NaN;
- [#72](https://github.com/marsoupilami25/flex-slider-card/issues/72),
  [#73](https://github.com/marsoupilami25/flex-slider-card/issues/73): the card does
  not come back well once a missing entity is there again;
- [#74](https://github.com/marsoupilami25/flex-slider-card/issues/74): a cover
  without position gives an empty card;
- [#75](https://github.com/marsoupilami25/flex-slider-card/issues/75): a reference
  that changes during a move can stay at its old place;
- [#77](https://github.com/marsoupilami25/flex-slider-card/issues/77): with `fixed`
  and values that are not in order at the start, the handle and the values bar do
  not agree.
