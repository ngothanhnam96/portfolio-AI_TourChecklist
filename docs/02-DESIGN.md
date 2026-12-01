# 02 — Design

## Look

**A guide's working folder.** Not a travel brochure and not a dashboard. The thing being imitated is
a printed sheet in a ring binder that someone has already worked through with a pen: warm paper,
dense type, ticks in the margin, a tab rail down the side.

Three decisions follow from that and the rest of this document is their consequence:

1. **Paper, not screen.** Light theme only — `color-scheme: light`, no dark variant. A brief is
   something people print or hand over, and a warm paper ramp is what it should look like on both.
2. **One accent, and it means "where you are".** Deep teal marks the active phase, the primary
   action and the progress bars. Nothing else in the chrome is coloured.
3. **The machinery is visible.** A panel at the foot of every sheet says what the rule set decided
   and what it dropped. This is a feature, not debug output.

## The ramp

Warm paper neutrals, because a cool grey reads as software and this should not.

| Token | Value | Used for |
|-------|-------|----------|
| `--paper` | `#f5f2eb` | the page |
| `--card` | `#fdfbf7` | the sheet and raised cards |
| `--raised` | `#efe9df` | rail tabs, inputs, inactive surfaces |
| `--raised-2` | `#e6dfd2` | pressed and hovered surfaces |
| `--line` | `rgba(31,27,22,0.10)` | hairlines |
| `--line-2` | `rgba(31,27,22,0.20)` | emphasised hairlines |
| `--ink` | `#1f1b16` | primary text |
| `--ink-2` | `#5e554a` | secondary text |
| `--muted` | `#7b7266` | meta, counts, captions |
| `--accent` | `#0d6b66` | active phase, primary action, progress |
| `--accent-soft` | `#e4efed` | the active tab's bed |

Every neutral is warm-tinted toward the same brown, so the paper never looks like a yellowed white.

### The one place colour is allowed

The **season strip** and the **map** are the only coloured things, and each colour carries a meaning
that a legend states on screen:

| Token | Value | Meaning |
|-------|-------|---------|
| `--s-cold` | `#8296ad` | cold |
| `--s-cool` | `#76a3a0` | cool |
| `--s-good` | `#2f8d7f` | comfortable |
| `--s-warm` | `#c08a4d` | warm |
| `--s-hot` | `#b0603c` | very hot |
| `--s-wet` | `#5d7f93` | heavy rain |
| `--land` | `#d6cdbd` | land on the locator map |

Twelve cells, one per month, 2px apart, 16px tall. It is the densest piece of information in the
product: a traveller reads a whole year's climate in one glance and picks a month.

## Type

System faces, so there is no font file to load:

- `--font` — `"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, …`
- `--mono` — `"Cascadia Mono", "SF Mono", Consolas, ui-monospace, …` for dates, counts, times and
  item ids.

Base is `400 14px/1.5`. The scale runs 8, 10, 11, 12, 13, 14, 15, 16, 20, 26, 30, 32 — the small end
is for the season strip's month numbers and the map's labels, which are drawn inside SVG and need to
be smaller than body text to fit. Weight does not carry hierarchy; size and colour do.

## Layout

A three-row app shell: a 56px sticky top bar, the content, and a footer carrying the honesty note.

**The chooser** is a two-column grid, `minmax(360px, 430px) 1fr`, capped at 1560px. The destination
list scrolls on the left; the locator map and the five-phase preview stick on the right at `top:
88px`. The map is on the right because it is the thing you glance at while reading names on the left.

**The brief** is a three-column grid, `248px minmax(0, 1fr) 320px`, capped at 1600px:

- **Left, the rail.** The five phase tabs, each with its window (`−90 đến −1 ngày`, `ngày 1`,
  `ngày 1–n`, `suốt chuyến`, `ngày n`), a `done/total` count and a progress bar. Below them, the
  saved trips. Sticky at `top: 80px`.
- **Middle, the sheet.** One phase at a time, so the page is readable rather than endless. A `.rings`
  strip of 14 marks sits on its left edge — the binder holes. They are hidden below the two-column
  breakpoint, because a punched hole on a phone is a lie.
- **Right, the folio.** The destination's facts in a two-column grid, the exports, the save button.
  Sticky at `top: 80px`.

At 1240px the folio drops and the grid becomes `220px minmax(0, 1fr)`. At 860px the phase preview
collapses to one column per row.

**Print mode** replaces the grid with a single centred `minmax(0, 1000px)` column and lays all five
phases out flat, because a printed brief that only shows one phase is useless.

### The countdown

The preparation phase does not render as a list. It renders as a dated countdown: a 20px marker rail
on the left with the step dots, and the bucket's items on the right — `grid-template-columns: 20px
1fr` with a 16px gap. Each step is headed with the real calendar date, counted back from the trip's
start. **Buckets with nothing in them are not drawn**, so a short trip does not show six empty steps.

### The day cards

The daily phase renders as day cards, each stop a `24px 56px 1fr` row: the tick box, the time, then
the stop. The 56px column is mono, so times line up down the day. An empty day collapses to a single
flex row with a muted line explaining that the dataset ran out of matching stops, rather than being
padded with filler.

## Honesty in the interface

Four places where the design is built to make a limit visible rather than hide it.

1. **The resolutions panel.** At the foot of every sheet: `<conflict> — giữ <winner>, bỏ <loser>`,
   with the reason. The user can see that the engine had three footwear rules and why one won.
2. **The rule count.** The brief reports how many rules fired out of how many exist, so a thin result
   looks thin instead of looking complete.
3. **The verify tag.** Items built from anything that moves carry *cần xác minh*, and the count sits
   at the top of the sheet beside the one honesty line.
4. **The map's own caption.** Printed under the map head: a locator diagram, not an accurate
   geographic map. The land grid is coarse on purpose and looks it, which is the point — it cannot be
   mistaken for a survey.

## The locator map

Drawn in code. Land is a list of 60-odd `[lonMin, lonMax, latMin, latMax]` boxes rasterised onto a
4°-per-cell grid, projected equirectangular from −180…180 and −56…80. No tiles, no network, no image
file, no map library. A destination is a dot with a ring that fades in on hover, `transition: opacity
0.15s`.

The coarseness is deliberate. A smooth coastline would imply precision the data does not have.

## Icons

43 icons, drawn in code in `src/ui/icons.js` as path and circle fragments on a 24-unit grid, rendered
at 14 or 16px. One stroke weight, `currentColor`, so an icon takes the colour of the text role around
it. No icon font, no sprite sheet, no emoji anywhere in the interface.

## Motion

One curve, `cubic-bezier(0.22, 1, 0.36, 1)`, and almost nothing moving.

- Hover and press on controls: `background-color`, `border-color` and `color` at 0.15s. A 0.12s
  `transform` on the press.
- The phase progress bar's `width` at 0.3s — the one place width is animated, and it is a bar whose
  whole job is to show a width.
- The map's hover ring fades `opacity`; the dot's `r` grows.
- The skip link's `top` at 0.16s.
- The `why` disclosure rotates its chevron 0.16s.

No entrance animations, no loops, nothing that pulses, nothing parallax. A brief appears; it does not
arrive.

## Copy

- Vietnamese throughout, including every rule's title and reason.
- **No exclamation marks**, anywhere, and a test enforces it.
- Counts and dates are mono and tabular.
- When the engine falls back, the copy names what it did: *"Không có 'x' trong dữ liệu, nên đã lấy
  điểm gần nhất theo toạ độ: …, cách khoảng N km."* It never silently substitutes.
