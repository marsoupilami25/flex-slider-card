#!/usr/bin/env bash
# The browser of the visual tests: the Chromium of the official Docker image of
# Playwright, so that the fonts are the same on every computer. The tests start
# and stop it themselves; start it here to keep it between two runs.
#
#   scripts/visual-browser.sh start | stop
set -euo pipefail

cd "$(dirname "$0")/.."
name=flex-slider-card-visual-browser
port=${VISUAL_BROWSER_PORT:-3125}
version=$(node -p 'require("playwright/package.json").version')
image=mcr.microsoft.com/playwright:v$version-noble

case "${1:-}" in
  start)
    if ! docker info >/dev/null 2>&1; then
      echo "Docker is not running: the visual tests need it. Start it, then run them again." >&2
      exit 1
    fi
    # A browser of another version of Playwright is of no use
    if [ "$(docker inspect -f '{{.Config.Image}}' "$name" 2>/dev/null)" != "$image" ]; then
      docker rm -f "$name" >/dev/null 2>&1 || true
      docker image inspect "$image" >/dev/null 2>&1 || echo "Download of $image (about 2 GB)..."
      # Only this computer can reach it. Playwright comes from node_modules: same version.
      docker run --detach --rm --init --ipc=host --name "$name" \
        --user pwuser --workdir /home/pwuser \
        --publish "127.0.0.1:$port:3000" \
        --volume "$PWD/node_modules:/playwright/node_modules:ro" \
        "$image" node /playwright/node_modules/playwright/cli.js run-server --port 3000 --host 0.0.0.0 >/dev/null
    fi
    for _ in $(seq 100); do
      if docker logs "$name" 2>&1 | grep -q "Listening on"; then
        exit 0
      fi
      sleep 0.1
    done
    echo "The browser of the visual tests did not start:" >&2
    docker logs "$name" >&2 || true
    exit 1
    ;;
  stop)
    docker rm -f "$name" >/dev/null 2>&1 || true
    ;;
  *)
    echo "Usage: $0 start | stop" >&2
    exit 2
    ;;
esac
