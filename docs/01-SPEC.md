# 01 — Spec

## What it is

**Cẩm Nang Điểm Đến / TourChecklist** is a reusable browser engine that turns a destination and a
trip profile into a complete traveller's brief covering the whole life of a trip, and shows which
rule produced every line. It ships with a reference interface that proves the engine works; the
engine itself is the product.

## Who it is for

Anyone who has to hand someone else a trip they can actually follow: a small tour operator writing
briefs by hand for every booking, a corporate travel desk, a guide onboarding a group, a travel
product that wants to turn a chosen destination into a checklist rather than a brochure.

## The unit of work

A **brief**, not a packing list. Five phases, in this order, which never merge:

| Phase | id | Window | Produced by |
|-------|----|--------|-------------|
| Chuẩn bị | `prepare` | 90 → 1 days before | 62 rules, bucketed into a dated countdown |
| Khi tới | `arrival` | first 24 hours | 12 rules |
| Mỗi ngày | `daily` | day 1 → n | the itinerary generator, no rules |
| Văn hoá và an toàn | `culture` | throughout | 8 rules |
| Trước khi về | `departure` | last day | 7 rules |

The preparation phase is further bucketed at **90, 30, 14, 7, 2 and 1 days** before departure, and
each bucket is resolved to a real calendar date from the trip's start date. A bucket with no items is
not rendered.

## Engine requirements

### Profile

- Accept a partial profile and fill it: destination slug, start date, length in days, party type,
  origin country, interests, budget band, mobility level, diet, whether they will drive, months of
  passport validity left.
- Clamp rather than reject. Trip length clamps to 1–30 days. An unknown enum value falls back to a
  documented default.
- **List every field it had to change** in `fallbacks`, so an interface can say what it corrected
  instead of silently disagreeing with the user.
- Never throw on bad data. Throw only when `input` is not an object at all.

### Facts

Derive a flat bag of **58 boolean flags** plus structured `trip`, `climate`, `visa` and `festivals`
blocks, from the destination record and the profile together. The flags are what rules read, and they
must include:

- **Documents and money** — the visa route for *this origin region*, whether an electronic entry
  permit is mentioned, whether the passport is under 7 months, whether the destination is cash-first.
- **Power** — plug mismatch computed from the origin country's own plug types, and voltage mismatch
  between a ~110 V origin and a ~230 V destination or the reverse.
- **Health and safety** — tap water unsafe or caution, malaria, altitude at or above 2400 m, and the
  1200–2400 m band separately.
- **Transport** — driving-side flip, computed only when the traveller said they will drive.
- **Culture** — religious sites, strict or modest dress, limited English.
- **Season and weather** — wet and very wet from the month's rain band, hot and very hot from the
  month's high, cold and freezing from the month's low, whether the month is in the destination's
  best season, and whether any festival overlaps the travel window.
- **Party, mobility, diet, interests** — pacing by party type, wheelchair and limited mobility,
  each diet separately plus an `anyAllergy` roll-up, and one flag per interest tag.

### Rules

- A rule is a **plain frozen object**, never a function. The built-in set is an exported array, and
  `applyRules` takes a rule set as an argument, so a caller can extend or replace it with data alone.
- A declarative condition language with twelve forms: `flag`, `not`, `all`, `any`, `truthy`, `has`,
  `eq`, `gte`, `gt`, `lte`, `lt`, `in`. A missing condition and `true` both mean "always". **An
  unrecognised condition returns false rather than throwing**, so one bad rule cannot break a brief.
- `{{dotted.path}}` templates in titles and reasons, filled from the fact bag. Arrays join with a
  comma; a missing value becomes an empty string.
- Priority 0–100 decides order inside a bucket and who wins a conflict.
- Seven conflict keys: `passport`, `visa`, `insurance`, `money`, `footwear`, `clothing-top`, `water`.
  Items sharing a key keep only the highest priority one, and **every loser is recorded with the
  reason it lost**, because the interface has to be able to explain an omission.
- Each item declares its `source`: `rule`, `dataset` or `default`.
- Skip a malformed rule — null, or missing an `id` — instead of failing the brief.

### Itinerary

- Build a dated plan from the destination's attractions, scored by interest match.
- Respect the pacing table: solo 5 stops a day, couple 4, family with teens 4, family with young
  children 3, older 3, group 3, business 2.
- Never place an attraction on the weekday it is usually closed.
- Drop trail stops when mobility is limited, long trips when there are young children, and cut to two
  stops a day for a business trip — and **state in the plan's notes which filter removed what**.
- Give every day an indoor fallback for bad weather.
- When the dataset cannot fill the requested days, leave the remaining days honestly empty rather
  than repeating stops; when nothing matches the chosen interests, fall back to the city's main sights
  and say so.
- Travel time between stops is derived from a rough position in kilometres from the city centre and
  rounded to five minutes. It is a plausible gap, not a routing result.

### Determinism

The same profile must always produce the same brief. The RNG is seeded from the profile, and the
engine reads the clock in exactly one place: filling a start date the caller left out.

## Dataset

Curated, hand-written, built in. **27 destinations across 26 countries**, carrying 216 attractions,
135 dishes, 77 festivals, 77 scams, 108 etiquette notes and 80 laws.

Facts were chosen to be things that are **stable**: plug type, currency, emergency number, climate
shape, driving side, which dish a city is known for, the taxi trick run at that particular airport.
Everything that moves is expressed as a band or a qualitative note, carries `DATASET_AS_OF`, and the
items built from it are tagged *cần xác minh*.

`climate.rain` is a **0–4 wetness band, not millimetres**, because a band is what a packing decision
needs. Costs are two-ended ranges rather than single figures, and a test enforces that — though no
rule or view reads them yet, and the unit they are expressed in is not recorded.

The slug contract is `<city-or-area>-<iso2>`, lowercase ASCII, diacritics stripped, spaces to
hyphens, shared with the companion tool.

## Interface requirements

- Vietnamese throughout. Light theme only.
- A chooser screen: search that ignores diacritics, a season strip per destination, a locator map
  drawn in code which states that it is a locator diagram and not an accurate map.
- A brief screen: a phase rail with a live `done/total` per phase, the sheet, and a folio holding the
  destination facts and the exports.
- Ticking persists. Up to 12 saved trips in `localStorage`, validated on read so a bad write in an
  older build cannot lock the traveller out.
- Export to Markdown with the ticks rendered as checked boxes, and to JSON.
- The full profile round-trips through the query string, so a brief is a shareable link.
- A print mode that lays all five phases out flat.
- The honesty line and the dataset review date are visible on every brief.

## Out of scope

- Booking, payment, or any live availability.
- Real visa determination, real pricing, real opening hours.
- Routing or maps beyond the locator diagram.
- Accounts, sync, a server of any kind.
- Any language other than Vietnamese in the interface.

## Non-negotiables

- Zero runtime dependencies. No build step. No `fetch` anywhere.
- No image, audio or font files: the map, the icons and the season strips are drawn in code.
- `src/core` never touches the DOM, `window`, `document` or `localStorage`, and a test asserts it.
- The engine never mutates the dataset.
- Every exported function carries a JSDoc block with its arguments, its return shape, its error
  cases and a runnable example.
- No exclamation marks in any interface or rule text, and a test enforces it.
