#!/usr/bin/env bash
# Set up the config folder of a test Home Assistant with the manual tests:
# - links configuration.yaml, packages/, dashboards/ and themes/ to this
#   repository. An existing file or folder is first renamed to <name>.bak;
# - fills www/ with copies (Home Assistant refuses the links that leave www/):
#   the loader of the card, and the other cards and the image that the views use,
#   in pinned versions.
# The rest of the folder (account, database, history) is not touched.
#
# Usage: tests/manual/link_config.sh [HA_CONFIG_DIR]   (default: ~/fsc-dev/config)
set -euo pipefail

manual="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
target="${1:-$HOME/fsc-dev/config}"

# A new version of a card also goes in extra_module_url (config/configuration.yaml).
card_mod="https://raw.githubusercontent.com/thomasloven/lovelace-card-mod/v4.2.1"
shutter_card="https://raw.githubusercontent.com/marcelhoogantink/enhanced-shutter-card/v1.6.1/dist"
expander_card="https://github.com/MelleD/lovelace-expander-card/releases/download/7.5.1"
caule="https://raw.githubusercontent.com/ricardoquecria/caule-themes-pack-1/v.1.3.3"

link() {
  local src="$1" dest="$2"
  if [ -L "$dest" ]; then
    rm "$dest"
  elif [ -e "$dest" ]; then
    if [ -e "$dest.bak" ]; then
      echo "$dest.bak already exists: move it away first." >&2
      exit 1
    fi
    mv "$dest" "$dest.bak"
    echo "Saved $dest to $dest.bak"
  fi
  ln -s "$src" "$dest"
  echo "$dest -> $src"
}

# Download $1 to $2, unless this same URL was already downloaded there.
download() {
  local url="$1" dest="$2"
  [ -e "$dest" ] && [ "$(cat "$dest.url" 2>/dev/null)" = "$url" ] && return
  mkdir -p "$(dirname "$dest")"
  curl -fsSL --retry 2 -o "$dest.part" "$url"
  mv "$dest.part" "$dest"
  echo "$url" > "$dest.url"
  echo "$dest <- $url"
}

mkdir -p "$target/www"
for name in configuration.yaml packages dashboards themes; do
  link "$manual/config/$name" "$target/$name"
done

cp "$manual/loader.js" "$target/www/flex-slider-card-loader.js"

# In parallel: these are small files.
pids=()
download "$card_mod/card-mod.js" "$target/www/community/card-mod/card-mod.js" & pids+=($!)
# The card looks for its images in /local/community/enhanced-shutter-card/.
for file in enhanced-shutter-card.js esc-window.png esc-view.png esc-shutter-slat.png esc-shutter-bottom.png; do
  download "$shutter_card/$file" "$target/www/community/enhanced-shutter-card/$file" & pids+=($!)
done
download "$expander_card/expander-card.js" "$target/www/community/expander-card/expander-card.js" & pids+=($!)
# Background of the theme Caule Black Purple Glass.
download "$caule/themes/purple.jpg" "$target/www/caule/purple.jpg" & pids+=($!)
for pid in "${pids[@]}"; do wait "$pid"; done

echo "Done. Next: npm run watch:ha, then start Home Assistant."
