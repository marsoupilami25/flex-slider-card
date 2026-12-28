# Manual tests

A Home Assistant configuration to check the card by eye: 30 views in six
dashboards, with the entities, the themes and the other cards that they need.

```text
tests/manual/
  config/
    configuration.yaml        dashboards, themes, modules of the frontend
    packages/entities.yaml    test entities
    dashboards/*.yaml         one dashboard per layout: the list of its views
    dashboards/views/*.yml    the views
    themes/caule.yaml         the 8 Caule themes that the views use
  link_config.sh              sets up the config folder of a Home Assistant
  loader.js                   loads the last build of the card
```

## Setup

You need a Home Assistant for the tests only, for example in a Python virtual
environment:

```bash
python3 -m venv ~/fsc-dev/.venv
~/fsc-dev/.venv/bin/pip install homeassistant
```

1. Link the configuration into its config folder:

   ```bash
   tests/manual/link_config.sh ~/fsc-dev/config
   ```

   An existing `configuration.yaml`, `extra_modules.yaml`, `packages`, `dashboards`
   or `themes` is first renamed to `.bak`. The script also downloads into `www/`, in pinned
   versions, [card-mod](https://github.com/thomasloven/lovelace-card-mod),
   [enhanced-shutter-card](https://github.com/marcelhoogantink/enhanced-shutter-card),
   [Expander Card](https://github.com/MelleD/lovelace-expander-card)
   and the background of the Glass theme.

   The view 32 needs one more step: [Try the view of UIX](#try-the-view-of-uix).

2. Build the card, and leave this command running:

   ```bash
   npm run watch:ha
   ```

   For another config folder than `~/fsc-dev/config`, set `HA_CONFIG_DIR`.

3. Start Home Assistant, then create a local account the first time:

   ```bash
   ~/fsc-dev/.venv/bin/hass -c ~/fsc-dev/config
   ```

The port is 8123, unless you change it in *Settings > System > Network*. Home
Assistant then asks you to confirm the new port, and goes back to the old one
after 5 minutes without an answer. It keeps the port in the config folder: an
`http:` block in `configuration.yaml` is deprecated, and refused from
Home Assistant 2027.2.

## Use

| Change | To see it |
|---|---|
| The card (`src/`) | refresh the page: `watch:ha` has already built it |
| A view or a dashboard | in the dashboard, menu *⋮ > Refresh*: refreshing the page is not enough for a view |
| `configuration.yaml`, `extra_modules.yaml`, `packages/`, `themes/` | restart Home Assistant |
| `loader.js`, the version of another card | run `link_config.sh` again, then restart |

The entities go back to their initial value at each restart, so the views look
the same every time.

The numbers in the titles keep the dashboards in this order in the sidebar:

| Dashboard | Views |
|---|---|
| *1. Horizontal sections* | 01 to 04 |
| *2. Horizontal masonry* | 05 to 12 and 32 |
| *3. Vertical sections* | 13 to 16 |
| *4. Vertical masonry* | 17 to 22 |
| *5. Adaptive state, shutter and expander* | 23, 30 and 31 |
| *6. Dark themes* | 24 to 27 |

Each view explains itself, in its first column: what it tests, the labels that it
uses, and what to expect.

What to check:

- each view, in its theme, does what its *Expected* list says;
- the views without a theme (01, 06, 12, 15, 18, 22, 23, 30, 31) also in the dark mode
  of Home Assistant: choose it in your user profile.

## Try the view of UIX

[UIX](https://github.com/Lint-Free-Technology/uix) and card-mod cannot be installed
together, so the view `32_horizontal_masonry_uix.yml` has no style by default.

1. Install UIX in place of card-mod:

   ```bash
   tests/manual/link_config.sh --uix ~/fsc-dev/config
   ```

2. Restart Home Assistant.
3. The first time only: *Settings > Devices & services > Add integration >
   UI eXtension*, then refresh the page.
4. Open *2. Horizontal masonry > UIX*. The view *CSard_mod* must look the same: UIX
   also reads `card_mod`.

To come back to card-mod, run the script without `--uix`, then restart. Home
Assistant then says that the integration UIX is missing: this is expected.

The script installs UIX 9.1.0, the last version for Home Assistant 2026.11. Version 10
needs Home Assistant 2026.12.

## Entities

| Entity | Use |
|---|---|
| `input_number.inputnumbertest1` to `inputnumbertest4` | handles |
| `input_number.inputnumbertestref` | reference entity, conditions of the adaptive state |
| `input_datetime.inputheuretestmin`, `inputheuretestmax` | handles, time only |
| `number.numbertestmin`, `number.numbertestmax` | handles, `number` domain |
| `cover.volettest` | shutter |

The two `number` and the cover are template entities. Each one keeps its value in
an `input_number`.

To use a view in your own Home Assistant, paste its YAML in the raw editor of a
view. Create the entities above first, or replace them with yours.

## Views

The files are prefixed to keep a stable order:

- horizontal views first, then vertical views;
- `sections` before `masonry`;
- base views, then `bubbles`, then `ticks`, then `bubbles + ticks`.

These views focus on one subject:

| View | Subject |
|---|---|
| `06_horizontal_masonry_horizontalwidth.yml` | `horizontalwidth` |
| `07_horizontal_masonry_card_mod.yml` | styles set with card-mod |
| `09_horizontal_masonry_bubbles_dragonly.yml` | bubbles shown during a drag only |
| `12_horizontal_masonry_handlesbehavior.yml` | `handlesbehavior` |
| `18_vertical_masonry_verticallayout.yml` | `verticallayout` |
| `22_vertical_masonry_handlesbehavior.yml` | `handlesbehavior`, vertical |
| `23_adaptive_state.yml` | adaptive state |
| `24_dark_horizontal.yml` | dark theme (Caule Dark Orange) |
| `25_dark_vertical.yml` | dark theme, vertical (Caule Dark Blue) |
| `26_dark_adaptive_state.yml` | inactive card on a nearly black background (Caule Black Green) |
| `27_dark_glass.yml` | semi-transparent card background (Caule Black Purple Glass) |
| `30_shutter.yml` | `cover` entity, next to enhanced-shutter-card |
| `31_expander_card.yml` | the card inside Expander Card, and `disabled` |
| `32_horizontal_masonry_uix.yml` | the styles of the view 07, set with UIX |

To add a view, create its file in `config/dashboards/views/` with a `path` of its
own, and add it to a dashboard in `config/dashboards/`. Copy the Markdown card of
another view, and explain yours the same way.

## Abbreviations

The titles of the cards use short labels, to stay readable in narrow layouts. Each
view explains its own labels. This is the full list:

- `Std`: standard format
- `Cmp`: compact format
- `no tit.`: without title
- `VB`: values bar enabled
- no `VB` or `VB2` label: values bar disabled
- `VB2`: values bar with `digits: manual` and `nbdigits: 2`
- `Ref`: reference entity enabled
- `RefVB`: reference entity displayed in the values bar
- `RefVB2`: reference entity displayed in a large values bar with `valuesbartextlarge: true`
- `CEnd`: `connectend` enabled
- `Bul`: bubbles enabled
- `Bul+Tk`: bubbles and ticks enabled
- `Bul vis.`: bubble visibility test
- `Ref tip`: reference entity bubble tooltip enabled
- `Tk`: ticks enabled
- `4/1`, `5/2`, `6/3`, etc.: `majorticks` / `minorticks`
- `inum`: `input_number` case
- `num`: `number` domain case
- `time`: `input_datetime` case
- `g off`: no explicit grid sizing
- `rA`: rows auto
- `r1`, `r2`, `r3`: grid rows `1`, `2`, `3`
- `hA`: automatic height
- `h1`, `h2`, `h3`: forced vertical height `1`, `2`, `3`
- `d0`, `d1`, `d2`: manual digits `0`, `1`, `2`
- `unit`: custom unit display test
- `W40`, `W50`, `W90`, `W100`: horizontal width percentage
- `RTL`: right-to-left direction
- `HB`: handles behavior test
- `AS`: adaptive state enabled
- `Ref>10 -> on`: the card is active when the reference is above 10
- `Ctx>10 -> on`: adaptive state condition without an explicit `entity`; it is evaluated against the first configured slider entity
- `disabled`: adaptive state condition is false and the slider is not editable
- `editable`: adaptive state condition is false but `editablewhenlinkedinactive` allows slider edits
- `vlay`: vertical layout
- `std`: standard vertical layout
- `mir`: mirrored vertical layout
- `on`: enabled / always visible
- `drag`: visible during drag only
- `mod`: `card_mod` or `uix` styling test
- `slider`: slider styling target
- `tip`: bubble tooltip styling target
