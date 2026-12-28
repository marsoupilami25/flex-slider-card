# Flex Slider Card Constitution

## Core Principles

### I. The specification comes first

- `specs/` says what the card does for its user. It has one folder per part of the
  card, not one per change: a change of behavior edits the existing `spec.md` first,
  in the same pull request as the code.
- `plan.md` and `tasks.md` are working files: they are not in git.
- When the card does not do what a spec says, the spec keeps the intended behavior.
  Its section *Known differences* links to the GitHub issue, until the fix.

### II. Short specs, with numbered requirements

- Simple English, short sentences. A spec says what the user sees, not how the code
  works.
- The headings give the structure. They never identify a requirement or a scenario.
- A requirement is a bullet: `- **DISP-BUB-1**: The card MUST …`. Its id is the code
  of the spec (`HDL`, `DISP`, `STATE`, `CFG`), the code of the section, and a number.
  It holds one rule.
- A scenario is a bullet under its requirement, with the id of the requirement and its
  own number: `- **DISP-BUB-1-S1**: **Given** …, **When** …, **Then** ….` *Given* is
  optional. Scenarios are examples: write one where it helps.
- A number never changes and is never used again. A new requirement takes the next
  number of its section. A removed one goes to a last section, *Retired
  requirements*, with what replaces it.

## Workflow

The rules for the code, the tests and the pull requests are in `CONTRIBUTING.md`.
Read it before you write a plan or change the code.

## Governance

A change of these principles goes through a pull request, as any other change, and
changes the version below.

**Version**: 1.0.0 | **Ratified**: 2026-12-28 | **Last Amended**: 2026-12-28
