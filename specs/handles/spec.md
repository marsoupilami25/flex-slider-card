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
- **HDL-PASS-2**: If the values are not in order when a move starts, the moved handle MUST
  be put in order with the others: with `fixed`, it goes alone to the nearest value that is
  in order; with `flexible`, it pushes the handles that are on its wrong side.
  - **HDL-PASS-2-S1**: **Given** `handlesbehavior` is `fixed`, and handles at 28 and 23,
    **When** the user moves the first one to 27, **Then** it goes to 23, and the second
    entity does not change.
  - **HDL-PASS-2-S2**: **Given** `handlesbehavior` is `flexible`, and handles at 28 and 23,
    **When** the user moves the first one to 27, **Then** the second one goes to 27 too, and
    both entities change.
  - **HDL-PASS-2-S3**: **Given** handles at 19, 30 and 26, **When** the user moves the first
    one to 21, **Then** only the first entity changes.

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
  - **HDL-SYNC-2-S2**: **Given** handles at 19 and 23, and the user who moves the first one
    to 21, **When** Home Assistant changes the second entity to 30 before the release,
    **Then** the first entity is set to 21, and the second one stays at 30.
- **HDL-SYNC-3**: When Home Assistant gives values that are not in order, the card MUST show
  each handle at the value of its entity, and MUST NOT change any entity by itself. The
  card then shows a [warning](../display/spec.md#values-not-in-order).
  - **HDL-SYNC-3-S1**: **Given** `handlesbehavior` is `fixed`, and handles at 19, 23 and
    26, **When** the second entity becomes 30, **Then** the handles are at 19, 30 and 26,
    and no service is called.
- **HDL-SYNC-4**: On release, HDL-PASS-1 MUST apply with the values that the other entities
  have at that moment, not with those from before the press.
  - **HDL-SYNC-4-S1**: **Given** `handlesbehavior` is `fixed`, and the user who has moved the
    first handle to 22, **When** the second entity goes from 23 to 20 before the release,
    **Then** the first entity is set to 20.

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
- **HDL-MISS-4**: The handle of an unavailable entity MUST stay at the last value that the
  card knows. With `fixed` and `flexible`, it stops the other handles there: if the entity
  comes back with the same value, the values are still in order. If it comes back with
  another one, HDL-SYNC-3 applies.
  - **HDL-MISS-4-S1**: **Given** `handlesbehavior` is `flexible`, and a second entity that
    is unavailable since it was at 23, **When** the user moves the first handle to 30,
    **Then** the first entity is set to 23, and the second one is not changed.
- **HDL-MISS-5**: If the entity was already unavailable when the card was opened, its handle
  MUST be at the start of the slider, and not stop the other ones.
- **HDL-MISS-6**: The handle of an unavailable entity, its bubble and its value in the
  values bar MUST have the warning color of the theme. If the card is inactive, they keep
  the disabled colors, as the rest of the card.
- **HDL-MISS-7**: An entity in the state `unknown`, which has no value yet, MUST be shown as
  an unavailable one, but its handle is free, so that the user can give it a value. Only the
  move of this handle changes its entity. During the move, the chosen value replaces `N/A`.
  - **HDL-MISS-7-S1**: **Given** handles at 19 and 23, whose second entity becomes
    `unknown`, **When** the user moves the first one to 30, **Then** it stops at 23 with
    `fixed` and `flexible`, and the second entity does not change.
- **HDL-MISS-8**: With `fixed` and `flexible`, when the user moves the handle of an entity
  that never had a value, it MUST go from the start of the slider to the first place where
  the values are in order without moving the handles that it passes. It keeps the warning
  color until there. If it is released before, it goes back to the start, and no service is
  called. From there, it has its usual color, and moves as any other handle.
  - **HDL-MISS-8-S1**: **Given** three handles at 19, unknown and 26, **When** the user
    releases the second one at 15, **Then** it goes back to the start, and nothing changes.
  - **HDL-MISS-8-S2**: **Given** the same handles, **When** the user releases the second one
    at 22, **Then** the second entity is set to 22, and the other ones do not change.
  - **HDL-MISS-8-S3**: **Given** the same handles, and `handlesbehavior` is `flexible`,
    **When** the user moves the second one to 30, **Then** it pushes the third one to 30.
- **HDL-MISS-9**: For a cover that gives no position, the card MUST show a message instead of
  the slider, and show the slider once the position is there.
