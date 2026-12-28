# Development

## Prerequisites

| Tool | Version | Used for | Install |
|---|---|---|---|
| Linux, or WSL2 on Windows | | everything below | |
| git | | the repository | `sudo apt install git` |
| Node.js, npm | Node 24 or later, npm 11 or later | the build, the tests, the lint | [nvm](https://github.com/nvm-sh/nvm): `nvm install 24` |
| Chromium of Playwright | the one of `package.json` | the component tests | below |
| Docker | | the visual tests | [Docker](https://docs.docker.com/get-docker/) |
| Python | the one that Home Assistant asks for | the test Home Assistant | |
| VS Code | | optional: the Testing tab, the lint in the editor | [below](#vs-code) |

On WSL, the npm of Windows may come first in the `PATH`. Check that Node and npm
are those of Linux:

```bash
command -v node npm    # must show ~/.nvm/versions/node/...
```

Then, in the repository:

```bash
npm ci
npx playwright install chromium-headless-shell                                # once, and after each new version of Playwright
sudo env "PATH=$PATH" npx playwright install-deps chromium-headless-shell     # its system libraries, once
```

`sudo` resets the `PATH`: `env "PATH=$PATH"` gives it the one with the Node of
nvm.

## Commands

| Command | What it does |
|---|---|
| `npm run build` | builds the card: `dist/flex-slider-card.js` |
| `npm run build:debug` | the same, for debugging |
| `npm run watch:ha` | builds in the test Home Assistant, again at each change; keep it running |
| `npm run typecheck` | checks the types |
| `npm test` | the component and unit tests |
| `npm run test:visual` | the visual tests |
| `npm run lint` | checks the code with ESLint, then Prettier |
| `npm run format` | corrects the format, and what ESLint can correct |

The tests are described in [tests/README.md](../tests/README.md).

## Test Home Assistant

A Home Assistant of its own, to see the card in real conditions. It lives outside
the repository:

```text
~/fsc-dev/
  .venv/     Home Assistant
  config/    its configuration; the files are links to tests/manual/config
```

To create it, and to use it: [tests/manual/README.md](../tests/manual/README.md).

To see a change of the card: leave `npm run watch:ha` running, start this Home
Assistant, change a file of `src/`, and refresh the page. `watch:ha` starts
neither Home Assistant nor a browser.

## Spec Kit

[Spec Kit](https://github.com/github/spec-kit) 1.5.1 helps to write a larger change
before its code, with Claude Code. Its files are in the repository: nothing to
install. The preset *lean* keeps its documents short.

To change what the card does:

1. Edit the `spec.md` of the part that changes, in [specs/](../specs/), by hand or
   with Claude. For a new part, use `/speckit-specify`.
2. `/speckit-plan`, `/speckit-tasks`, then `/speckit-implement`. They work on the
   folder named in `.specify/feature.json`, for example
   `{ "feature_directory": "specs/display" }`. `plan.md` and `tasks.md` are not in
   git.

The command `specify` is only needed for a new version of Spec Kit: see its
[upgrade guide](https://github.com/github/spec-kit/blob/main/docs/upgrade.md).

## VS Code

Extensions, installed in WSL when you use it:

| Extension | Use |
|---|---|
| Vitest (`vitest.explorer`) | the tests in the *Testing* tab |
| ESLint (`dbaeumer.vscode-eslint`) | the findings in the editor |
| Prettier (`esbenp.prettier-vscode`) | the format |
| Python and its debugger (`ms-python.python`, `ms-python.debugpy`) | Home Assistant started with *F5* |

- If the *Testing* tab does not find Node, set `vitest.nodeExecutable` to the path
  that `command -v node` gives.
- To start the test Home Assistant with *F5*, open `~/fsc-dev` in the same
  workspace, with this `~/fsc-dev/.vscode/launch.json`:

  ```json
  {
    "version": "0.2.0",
    "configurations": [
      {
        "name": "Home Assistant",
        "type": "debugpy",
        "request": "launch",
        "module": "homeassistant",
        "python": "${workspaceFolder}/.venv/bin/python",
        "args": ["--config", "${workspaceFolder}/config"],
        "justMyCode": false
      }
    ]
  }
  ```

- Two test suites with a browser at the same time, in VS Code and in a terminal,
  can overload the computer and make tests fail: run one at a time.

## Before a pull request

```bash
npm run lint
npm run typecheck
npm test
npm run test:visual
npm run build
```

Then look at the views that your change touches, in the test Home Assistant.

## Git blame

The whole code was formatted once. To skip this commit in `git blame` (GitHub does
it by itself):

```bash
git config blame.ignoreRevsFile .git-blame-ignore-revs
```

## Try it in your own Home Assistant

`npm run deploy` copies the last build over the card installed by HACS, with
`scp`:

- the card is already installed there with HACS;
- the server is named `ha` in your ssh configuration (`~/.ssh/config`);
- delete `flex-slider-card.js.gz` in `/root/config/www/community/flex-slider-card/`,
  otherwise Home Assistant keeps serving the old version.

`npm run all` checks the types, builds, then copies. To go back to the released
card, download it again in HACS.

## Release

For the maintainer. A release is a tag `vX.Y.Z` on `main`. The version goes
through a pull request, like any change:

1. On the branch of the release issue:

   ```bash
   npm version minor --no-git-tag-version     # or major, patch, X.Y.Z
   ```

   This changes the version in `package.json` and `package-lock.json`. Commit
   them, and open the pull request with the labels `tech` and
   `ignore-for-release`.
2. Once it is merged, tag `main`:

   ```bash
   git switch main && git pull
   git tag -a vX.Y.Z -m vX.Y.Z
   git push origin vX.Y.Z
   ```

The tag starts [release.yml](../.github/workflows/release.yml): the tests again,
the check that the tag is the version of `package.json`, the build, then the
GitHub release with `flex-slider-card.js`. Its notes are made from the labels of
the merged pull requests ([release.yml](../.github/release.yml)). HACS then offers
the new version.

If the workflow fails, there is no release. Fix through a pull request, then move
the tag to the new commit of `main`:

```bash
git tag -d vX.Y.Z && git push origin :refs/tags/vX.Y.Z
git switch main && git pull
git tag -a vX.Y.Z -m vX.Y.Z && git push origin vX.Y.Z
```
