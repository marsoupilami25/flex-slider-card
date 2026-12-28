# Tests

| Folder | Tests | How to run them |
|---|---|---|
| `component/` | the card in Chromium, used with a real mouse | `npm run test:component` |
| `unit/` | the logic, without browser | `npm run test:unit` |
| `visual/` | an image of each view, compared with its reference | `npm run test:visual` |
| `lint/` | ESLint, Prettier and the types | `npm run test:lint` |
| [manual/](manual/README.md) | views checked by eye in a test Home Assistant | [manual/README.md](manual/README.md) |

They all use the same views, `manual/config/dashboards/views/`, or the same
entities.

## Automatic tests

Once, after `npm ci`, download the browser:

```bash
npx playwright install chromium-headless-shell
```

On a new Linux, add `--with-deps` to install the system libraries too.

| Command | What it does |
|---|---|
| `npm test` | runs `component` and `unit` |
| `npm run test:coverage` | the same, and shows the code that no test reaches (details in `coverage/index.html`) |
| `npm run typecheck` | checks the types of the card and of the tests |

In VS Code, the **Testing** tab shows the four groups, with the extension
[Vitest](https://marketplace.visualstudio.com/items?itemName=vitest.explorer).

GitHub runs them on each pull request ([tests.yml](../.github/workflows/tests.yml)).
When the visual tests fail there, the images that differ are in the page of the
run, section *Artifacts*.

No Home Assistant is needed: [fakes.ts](fakes.ts) replaces it. It records the
services that the card calls, and changes the entities as Home Assistant does.

### Component tests

| File | What it checks |
|---|---|
| `views.test.ts` | each card of the 30 manual views shows up, without error |
| `display.test.ts` | title, handles, values bar, bubbles, reference, ticks, size |
| `drag.test.ts` | a move calls the right service; short press; order of the handles |
| `drag-display.test.ts` | the card during a move; value refused by Home Assistant |
| `adaptive-state.test.ts` | active or inactive card, locked or not |
| `errors.test.ts` | messages for a wrong configuration or a missing entity |
| `unavailable.test.ts` | an unavailable entity: its value, its handle, the other handles |
| `unknown.test.ts` | an entity that has no value yet: how it looks, and how the user gives the first value |
| `not-in-order.test.ts` | values that Home Assistant gives in the wrong order: the handles, the next move, the warning color |
| `editor.test.ts` | the visual editor, and its conditions |
| `known-bugs.test.ts` | see below |

### Unit tests

They add the cases that are too many for the component tests: conditions, hours
and time zones, limits and errors of the configuration, old options.

### Visual tests

They need [Docker](https://docs.docker.com/get-docker/): the browser is the
Chromium of the official image of Playwright (about 2 GB, downloaded once), so
that the fonts are the same on every computer. The tests start and stop it. To
keep it between two runs: `scripts/visual-browser.sh start`, then `stop`.

- `visual/references/`: the expected images, one per view of `manual/`.
- `visual/differences/`: after a failure, the image obtained (`-actual`) and the
  pixels that differ (`-diff`).

After a wanted change of the display, make the references again, **look at them**,
and commit them with the change:

```bash
npm run test:visual:update
```

A new version of Playwright changes the browser: make the references again too.

The images show the headings and the cards of this project only, in columns of
400 px, with the colors of the theme of the view. The elements of Home Assistant
and card-mod are replaced by simple ones: check the result in a real Home
Assistant with the [manual tests](manual/README.md).

### Lint

The same commands as in a terminal: `npm run lint` (ESLint, then Prettier) and
`npm run typecheck`. `npm run format` corrects the format, and what ESLint can
correct.

The rules are those of the Home Assistant frontend that apply to a card
(`eslint.config.mjs`). `src/frontend/`, copied from this frontend, is neither
linted nor formatted.

### Control tests

Each group has a `control.test.ts`. It makes a mistake on purpose, and passes
only if the checks detect it, for the right reason. If it fails, do not trust
the other results of the group.

### Known bugs

`known-bugs.test.ts` describes what the card should do, and what it does today.
These tests pass as long as the bug is there. Once a bug is fixed, its test
fails: replace it with a normal test.
