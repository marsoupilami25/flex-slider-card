# Tests

| Folder | Tests | How to run them |
|---|---|---|
| `component/` | the card in Chromium, used with a real mouse | `npm run test:component` |
| `unit/` | the logic, without browser | `npm run test:unit` |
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
| `npm test` | runs both groups |
| `npm run test:coverage` | the same, and shows the code that no test reaches (details in `coverage/index.html`) |
| `npm run typecheck` | checks the types of the card and of the tests |

In VS Code, the **Testing** tab shows both groups, with the extension
[Vitest](https://marketplace.visualstudio.com/items?itemName=vitest.explorer).

No Home Assistant is needed: [fakes.ts](fakes.ts) replaces it. It records the
services that the card calls, and changes the entities as Home Assistant does.

### Component tests

| File | What it checks |
|---|---|
| `views.test.ts` | each card of the 28 manual views shows up, without error |
| `display.test.ts` | title, handles, values bar, bubbles, reference, ticks, size |
| `drag.test.ts` | a move calls the right service; short press; order of the handles |
| `drag-display.test.ts` | the card during a move; value refused by Home Assistant |
| `adaptive-state.test.ts` | active or inactive card, locked or not |
| `errors.test.ts` | messages for a wrong configuration or a missing entity |
| `editor.test.ts` | the visual editor, and its conditions |
| `known-bugs.test.ts` | see below |

### Unit tests

They add the cases that are too many for the component tests: conditions, hours
and time zones, limits and errors of the configuration, old options.

### Control tests

Each group has a `control.test.ts`. It makes a mistake on purpose, and passes
only if the checks detect it, for the right reason. If it fails, do not trust
the other results of the group.

### Known bugs

`known-bugs.test.ts` describes what the card should do, and what it does today.
These tests pass as long as the bug is there. Once a bug is fixed, its test
fails: replace it with a normal test.
