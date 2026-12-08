# Design system

This is the visual language of the viewer. Every value lives as a CSS custom property in `assets/app.css`, and
components use the tokens rather than raw colours.

## Principles

1. **For every age.** Text is large and readable, touch targets are at least 44 px, and each screen gets a one-line
   explanation for newcomers (which can be switched off). There is also a "larger text" setting.
2. **Colour carries meaning.** The same colour means the same thing everywhere: the tree, the person card, the people
   page and the help key.
3. **OLED black or pure white by default.** Surfaces are `#000` or `#fff`, so the vivid colours do the talking. Four
   Two more styles restyle the same tokens (see [Themes](#themes)).
4. **Seamless.** Controls are full-height cells joined edge to edge by hairlines. There are no pills, outer boxes,
   rounded corners or padding around a group of controls.
5. **Dense and full width.** Pages use the whole screen, in as many columns as fit, without empty buffers.

## Tokens

### Surfaces

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | `#fff` | `#000` | Page background |
| `--ink` | `#000` | `#fff` | Text, icons, the selected generation |
| `--muted` | `#5c5c5c` | `#a3a3a3` | Secondary text |
| `--line` | `rgba(0,0,0,.12)` | `rgba(255,255,255,.17)` | Hairlines between cells and rows |
| `--press` | `rgba(0,0,0,.07)` | `rgba(255,255,255,.12)` | Hover and pressed background |
| `--accent` | `--c-blue` | `--c-blue` | Selection, focus, links |

The dark theme applies through `prefers-color-scheme` unless the user chose a theme in **Ja**
(`:root[data-theme="light|dark"]`).

### Themes

A theme is two separate choices, both saved per device.

- **Light, dark or auto.** This sets `data-theme="light|dark"` on `<html>`, or no attribute for Auto. Every light and
  dark rule already follows it.
- **A style.** Vivid is the plain default and sets no attribute. Vintage and Vaporwave set `data-palette="…"`. A style
  is more than colours: it swaps the interface font and restyles the whole app (corners, cards, lists, switches,
  buttons, the menu bar, the person panel and the tree cards).

`boot.js` also sets `data-scheme="light|dark"`, the scheme that results from those two choices. It follows the device
live in Auto. A style's dark version keys on that single attribute, so it does not have to repeat the
`prefers-color-scheme` logic.

| Style | Light | Dark | Character |
| --- | --- | --- | --- |
| Vivid | `#fff`, strong colours | `#000` (OLED) | Nunito, flat full-width cells, square edges, a colour bar under each tab |
| Vintage | Ivory `#f7f3ea`, ink `#1d2330`, bordeaux `#7b2032` | Night blue `#15171d`, parchment ink, brass `#c8a565` | EB Garamond everywhere with old-style figures, spaced capitals for section heads, square corners and fine rules, choices filled in bordeaux (brass at night), round cameo portraits with a brass ring, paper tree cards with a thin family-colour edge, a greeting by the time of day |
| Vaporwave | Lavender `#f4f1fb`, ink `#1d1838`, violet `#7a52f4` | Deep indigo `#0d0b1a`, violet `#a98cff` | Space Grotesk, sections as rounded floating cards, soft switches with a raised thumb, rounded-square gradient portraits, a frosted-glass menu bar, white tree cards with a gradient edge on a dot grid, a casual greeting |

- The palette blocks sit at the end of `app.css`. `:root[data-palette="x"]` holds the light tokens, and
  `:root[data-palette="x"][data-scheme="dark"]` holds the dark ones.
- A palette sets the font (`--font-ui`, `--font-name`, `--font-display`), surface, colour, card, highlight and
  generation tokens. The `--rel-*` tokens follow from `--c-*`. Style-only tokens: `--on-accent` (text on the accent),
  `--brass` (Vintage), `--edge-m`, `--edge-f`, `--elev` and `--r-lg|md|sm` (Vaporwave).
- Component rules follow the tokens, grouped per style. Tree-card rules use `:not(.is-dimmed)` so dimming still works.
- No decorations drawn for show (foil, seals, suns, lattices). A style earns its character from type, shape,
  spacing and colour. The Content Security Policy allows no `data:` images anyway.
- Every style:
  - cross-fades in through the View Transitions API, where the browser supports it
  - greets by name in a toast (`lookHi_<style>`)
  - themes the text selection, caret, form controls and scrollbars from `--accent` and `--ink`
- To add a style:
  1. Add it to `LOOKS` in `shell.js`, and to the `backgrounds` map and the allowed values in `boot.js`. The map also
     sets the browser bar colour.
  2. Add its light and dark token blocks, its component rules, and its picker miniature (`--m-*` for light and dark) in
     `app.css`.
  3. Add its name, its `_d` description and its `lookHi_` toast line in `i18n.js` (hr, en, de).

### Colours

`--c-blue`, `--c-green`, `--c-orange`, `--c-pink`, `--c-purple`, `--c-teal`, `--c-yellow`, `--c-red`, `--c-cyan` and
`--c-gray`. They are vivid on white, and lighter on black so they keep their contrast.

### Relations

| Token | Colour | Who |
| --- | --- | --- |
| `--rel-me` | pink | You |
| `--rel-parent`, `--rel-up` | orange | Parents, grandparents, aunts and uncles (above you) |
| `--rel-partner`, `--rel-inlaw` | purple | Partners and family by marriage |
| `--rel-child`, `--rel-down` | green | Children, grandchildren, nieces and nephews (below you) |
| `--rel-sibling`, `--rel-side` | red | Siblings and cousins (beside you) |
| `--rel-none` | muted | No known link |

Kinship labels in rows and cards use `color: var(--rel-<kind>)`, where the kind comes from `roleKind()` in
`family-model.js`.

### Generations

`--gen-p1` to `--gen-p4` run warm for generations above you (yellow, orange, red, violet). `--gen-m1` to `--gen-m4` run
cool for generations below you (green, cyan, blue, indigo). Set `data-gen="<offset>"` (clamped from −4 to 4) on an
element and use `var(--g)`. Offset `0` is `--ink`.

### Spacing and size

| Token | Value | Notes |
| --- | --- | --- |
| `--cell-h` | `52px` | Height of a band cell (tree band, page bands, search) |
| `--gutter` | `16px`, then `20px` at 600 px and `24px` at 1200 px | Side padding of rows and bands |
| `--sec-y` | `10px` (`7px` on short screens) | Vertical rhythm between sections |
| `--nav-h` / `--nav-w` | `62px` / `72px` | Phone tab bar and desktop rail |
| `--panel-w` | `clamp(340px, 30vw, 540px)` | Desktop person panel |

## Components

### Band and cell

A band is a row of cells with a `--line` border at the bottom.

- Each cell is a full-height button with no radius, separated from its neighbour by `border-left: 1px solid
  var(--line)`.
- **Colour bar:** `box-shadow: inset 0 -3px 0 var(--tone)` along the bottom edge.
- **Selected:** `background: var(--tone)` with text in `--on-tone`, which is white in light mode and black in dark
  mode.
- **Hover:** `background: var(--press)`, only under `@media (hover: hover)`.

Examples: the tree band, the Osobe views and jump strip, `.segmented` choices, `.actions` button strips, and the search
field.

### Rows

A person row has a 40 px rounded-square avatar (initials on a hue from the id when there is no photo), a bold name, a
muted second line, and the relation label on the right in its relation colour.

- Rows are split by hairlines.
- `aria-current="true"` marks the person whose card is open (accent tint plus a 4 px bar on the left). `.is-me` adds a
  pink bar.
- People who have died show a greyscale photo.

### Group heads

A head is tinted with `color-mix(in srgb, var(--tone) 13%, var(--bg))` and carries a 3 px colour bar. It shows the
title, an optional muted subtitle (for example a year range), the count, and an action cell such as "U stablu". On
phones, heads stick below the "jump to" strip.

### Folds

`<details class="fold">` rows on Početna and Ja show an icon, a title and a one-line summary. The summary hides once
the fold is open, and the open folds are remembered per device.

## Layout

| Condition | Layout |
| --- | --- |
| Phone (default) | Bottom tab bar. The person card is a bottom sheet (peek, then full). |
| `min-width: 900px` and `min-height: 560px` | Left rail, the page, and a person panel on the right (in the tree by default, on other pages after a tap) |
| Short landscape (`max-height: 559px`, `min-width: 600px`) | Rail and side panel. "Everything turns" can rotate only the tree. |

Components adapt to their own width with **container queries** rather than to the viewport:

| Container | Element | Breakpoints |
| --- | --- | --- |
| `treebar` | Tree band | `<820` views in a dropdown; `≥820` the five views as a switch; `≥1120` generation steppers; `≥1460` side and cousins; `≥1680` counts on the views; tools are icon-only below 1000 |
| `psheet` | Person card body | `≥300` tiles and facts, `≥380` two-column relatives, `≥600` three-column relatives |
| `mefolds` | Ja settings | `≥620` label and choices side by side |
| `ppage` | Osobe | `<680` single column with sticky heads; `≥680` sticky band and columns; `≥1100` one-row band |

Long lists use CSS columns (`columns: 340px; column-rule: 1px solid var(--line)`) so wide screens fill with content.

## Typography

- **Nunito** for the interface. It is self-hosted (`assets/fonts/`, OFL 1.1), with Latin and Latin Extended subsets
  for Croatian diacritics. `--font-ui` falls back to the system UI font.
- **EB Garamond** (OFL 1.1, weights 400–800) is the whole interface in the Vintage style. `font-size-adjust` sizes
  its small x-height up to match the rest of the app.
- **Space Grotesk** (OFL 1.1, weights 300–700) is the whole interface in the Vaporwave style.
- Every display face is self-hosted with Latin and Latin Extended subsets, so č, ć, đ, š and ž never fall back.
- Weights: 850 for page titles and group heads, 750–800 for names and cells, 500–650 for secondary text.
- Numbers use `font-variant-numeric: tabular-nums` wherever they line up (counts, years).

## Icons

[Lucide](https://lucide.dev) (ISC): a 24 px grid with a stroke width of 2 and `currentColor`. Icons are inline SVG
paths in the `ICONS` map in `assets/viewer/shell.js`, rendered with `icon(name)` or with `<span data-icon="name">` in
static markup. To add one, paste the path data from Lucide into `ICONS` under a short name.

## Motion and accessibility

- Transitions are short (120–200 ms). Smooth scrolling respects `prefers-reduced-motion`.
- Choices use `aria-pressed`, and the current item uses `aria-current`. Every icon-only button has an `aria-label`,
  translated through `data-i18n-label`.
- The keyboard works on every page: `/` focuses search or the filter, and Esc clears or goes back. The tree adds its
  own shortcuts.

## Checklist for UI changes

- [ ] Uses tokens only: no new hex colours, and the same meaning for the same colour.
- [ ] Controls are seamless cells: no pills, gaps or boxes.
- [ ] Looks right at 390 px and 1440 px, in light and dark (spot-check Vintage or Vaporwave), and with larger text.
- [ ] Every string is translated (hr, en, de) and fits in German.
- [ ] `CACHE` in `sw.js` is bumped if shell files changed.
