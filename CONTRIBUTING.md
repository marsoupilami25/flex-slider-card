# Contributing

Thanks for your interest in Flex Slider Card! Bug reports, ideas, and pull
requests are welcome.

## Ask, report, propose

- **A question** (how to set it up, which option to use):
  [Discussions, Q&A](https://github.com/marsoupilami25/flex-slider-card/discussions/categories/q-a).
- **An idea** to talk over first:
  [Discussions, Ideas](https://github.com/marsoupilami25/flex-slider-card/discussions/categories/ideas).
- **A bug**, **a feature request**, or **a task** (documentation, CI,
  cleanup): [an issue](https://github.com/marsoupilami25/flex-slider-card/issues/new/choose),
  with its form.
- **A security vulnerability**: privately, see [SECURITY.md](SECURITY.md).

Issues and discussions are in English; French is welcome too.

## The workflow

Every change goes the same way, the maintainer's included:

1. **An issue.** Each change starts from an open issue. For a change of
   behavior, agree on it in the issue before you code.
2. **A branch** named `<issue number>-<short-title>`, e.g.
   `84-contribution-guide`. For the maintainer, the button *Create a branch* of
   the issue (box *Development*) makes it. From a fork, use the same name.
3. **A pull request** to `main`, filled from its template:
   - `Fixes #<issue number>` in the description;
   - the type of the change. It becomes **exactly one label of type** (below),
     which the maintainer sets if you cannot. The check `pr-rules` fails
     without the issue or the label.
4. **The checks** must pass:
   - `lint`, `card` and `visual`: the lint, the tests and the build. Run them on
     your computer first ([dev/README.md](dev/README.md#before-a-pull-request));
   - `hacs`: HACS accepts the card (skipped when the pull request comes from a fork);
   - `ha-config`: the latest Home Assistant accepts the configuration of the
     manual tests.
5. **Squash merge**: the title of the pull request becomes the commit on
   `main`. Write it as the line of a changelog, e.g. *Add a color per handle*.

## Labels

| Group | Labels | Use |
|---|---|---|
| Type: exactly one on a pull request | `bug`, `enhancement`, `documentation`, `tech`, `breaking-change` | the section of the release notes |
| State | `needs-triage`, `needs-info`, `duplicate`, `wontfix`, `good first issue`, `help wanted`, `ignore-for-release` | triage; `ignore-for-release` leaves a pull request out of the notes |

New issues get `needs-triage`, removed once looked at. `needs-info`: waiting
for an answer of the author. A question opened as an issue is converted to a
discussion. `good first issue` and `help wanted`: contributions welcome.

The labels are kept in [.github/labels.yml](.github/labels.yml): change them
there, not on GitHub. A label missing from this file is deleted.

## Project map

- **`src/`**: the source of the card.
  - The files of the card:
    - `flex-slider-card.ts`: the card;
    - `flex-slider-card-slider.ts`: its slider
      ([noUiSlider](https://refreshless.com/nouislider/));
    - `flex-slider-card-valuesbar.ts`: its values bar;
    - `flex-slider-card-entity.ts`: an entity.
  - `config/` holds the options: their types, their checks, the visual editor.
  - `css/` holds the styles of the two formats, standard and compact.
  - `conditional/` and `frontend/` come from the Home Assistant frontend: see
    their `COPYRIGHT.md`.
- **`specs/`**: the [specification](specs/) of the card.
- **`.specify/`**: the files of [Spec Kit](https://github.com/github/spec-kit), with
  the [principles of the project](.specify/memory/constitution.md). Its skills for
  Claude Code are in `.claude/skills/`.
- **`tests/`**: [README.md](tests/README.md) describes the tests, and
  [manual/README.md](tests/manual/README.md) the views checked by eye.
- **`dev/`**: [README.md](dev/README.md) is the development guide: the tools,
  the test Home Assistant, the build, the lint, the release.
- **`scripts/`**: the browser of the visual tests.
- **`.github/`**: the workflows, the forms of issues, the
  [template of pull requests](.github/pull_request_template.md),
  [the labels](.github/labels.yml) and
  [Dependabot](.github/dependabot.yml).
- **The root**: [README.md](README.md) is the user guide; `hacs.json` sets the
  install by HACS.

## Write the change

Work the way you like. The pull request is reviewed against what follows.

- **The specification.** [specs/](specs/) says in short what the card does:
  [handles](specs/handles/spec.md), [display](specs/display/spec.md),
  [adaptive state](specs/adaptive-state/spec.md),
  [configuration](specs/configuration/spec.md). A change of behavior updates it in
  the same pull request, and a fixed bug leaves its *Known differences*. How to
  write it, and how to number a requirement: the
  [principles of the project](.specify/memory/constitution.md). For a larger change,
  [Spec Kit](dev/README.md#spec-kit) can help; it is optional.
- **Documentation.** A new or changed option is described in the
  [README](README.md), in the same pull request.
- **The options.** A new option goes in the type of the configuration, in its
  check and in the visual editor, all in `src/config/`. Without the check, the
  card refuses the option.
- **Tests.** A new behavior comes with its test, and a fixed bug with a test that
  failed before. A change of the display updates the reference images: look at
  them before you commit them ([tests/README.md](tests/README.md#visual-tests)).
- **Existing dashboards** keep working: an option that is renamed or removed is
  still accepted. When it cannot be, the change is a `breaking-change`, for the
  next major version. Say so in the issue.
- **Lint and format**: the rules of the Home Assistant frontend, with ESLint and
  Prettier.

## Dependencies

Dependabot opens one grouped pull request per ecosystem each month (GitHub
Actions, npm), labeled `tech` and `ignore-for-release`, with no issue needed.
Some packages are updated by hand: see
[.github/dependabot.yml](.github/dependabot.yml).

## Release

The maintainer releases ([dev/README.md](dev/README.md#release)). Versions
follow [semantic versioning](https://semver.org/): a `breaking-change` makes a
major version.
