# 03 — Tasks

## Done

- **Dataset.** 29 destinations across 27 countries, carrying 232 attractions, 145 dishes, 83
  festivals, 85 scams, 119 etiquette notes, 90 laws, and a per-origin-region visa note for all seven
  regions. Reviewed `2026-12-01`.
- **Profile.** `normalizeProfile` fills a complete profile from nothing, clamps the trip length to
  1–30 days, falls back on unknown enum values and reports every field it had to change.
- **Facts.** `deriveFacts` produces 58 flags plus the `trip`, `climate`, `visa` and `festivals`
  blocks, including the per-origin plug and voltage mismatch and the driving-side flip.
- **Rule engine.** A twelve-form declarative condition language, `{{dotted.path}}` templates, 89
  built-in rules, priority ordering, conflict resolution across seven keys with every loser recorded,
  and malformed rules skipped rather than fatal.
- **Itinerary.** Dated day plan, interest scoring, the pacing table, weekday closures, travel time
  between stops, an indoor fallback per day, and written notes when a filter removed stops.
- **Brief.** `generateBrief` assembles all five phases, buckets the preparation phase into a dated
  countdown, and reports counts by phase and by source plus how many rules fired out of how many
  exist.
- **Handoff.** The 14-key link contract, parse and build, with forgiving aliases and a report of what
  it dropped. Proximity fallback when the slug is unknown, with the distance stated.
- **Exports.** Markdown with ticks rendered as checked boxes, and JSON that parses back with the same
  counts.
- **Interface.** Chooser with diacritic-insensitive search, season strips and the locator map; brief
  with the phase rail, the dated countdown, day cards, the resolutions panel and the folio; print
  mode across all five phases; up to 12 saved trips in validated `localStorage`.
- **Tests.** 81 across three files, no fixtures on disk, including one that asserts the engine never
  touches the DOM and one that asserts no rule text uses an exclamation mark.
- **CI and Pages.** Syntax check plus tests on Node 20, 22 and 24; Pages deploy gated on the tests.

## Known gaps, in the order they should be closed

1. **`costs` is carried but never used, and has no unit.** Every destination has five cost bands and
   a test guards their shape. `summariseDestination` copies them into `brief.destination.costs`, so
   they do reach the JSON export — but **no rule reads them, no screen shows them, and the unit they
   are expressed in is recorded nowhere** in the dataset, the docs or the types. Either surface them
   in the folio with an explicit unit and the `asOf` caveat, or drop the field. Shipping numbers whose
   unit nobody has written down is the one option that should not survive.
2. **No rule produces more than one item.** `applyRules` supports a rule with an `items[]` array, and
   the test *"a rule producing several items gets them all, each with its own bucket"* pins the
   behaviour — but zero built-in rules use it. Several rules that currently repeat themselves across
   buckets could collapse into one.
3. **The `daily` phase has no rules.** All 89 live in `prepare` (62), `arrival` (12), `culture` (8)
   and `departure` (7). Daily content comes only from the itinerary generator, so there is no way to
   add a rule-driven daily line — "carry small notes for the toll road", "the market is cash only" —
   without touching `itinerary.js`.
4. **Festival dates are fixed windows even when lunar.** A festival record carries `lunar: true` and
   an approximate `from`/`to`, but nothing computes the actual lunar date for the travel year, so a
   Tết or Trung thu clash can be out by a couple of weeks. Either compute it or make the interface say
   the window is approximate for lunar entries specifically.
5. **No guide for adding a destination.** `destinations.js` is 2630 lines and a new entry has to
   satisfy the shape the `destinations` tests assert. That contract deserves its own document with a
   fill-in-the-blanks template, the way a contributor would actually need it.
6. **Vietnamese is hardcoded.** Every rule title, reason and label is a Vietnamese literal inside the
   source. Nothing is wrong with shipping one language, but there is no seam for a second: the strings
   are not separated from the logic.
7. **Mobility is coarse.** `limited` and `wheelchair` both just remove trail stops. The dataset has
   no step-free or accessibility field per attraction, so the engine cannot do better than that, and
   the day plan's note should probably be more explicit about how blunt the filter is.
8. **`driveSideFlip` only fires when `driving` is true.** Correct for a hire car, but a pedestrian in
   a left-hand-drive country also needs to be told which way to look before crossing. That is a
   separate rule and it does not exist.

## Not planned

- Booking, payment, availability, or any live feed.
- Real visa determination. The curated note plus the *cần xác minh* tag is the honest ceiling for a
  tool with no authority behind it.
- Routing, or a real map. The locator diagram is deliberate and the coarseness is the message.
- Accounts, sync or a server. `localStorage` and a shareable link cover the actual need.
- A dark theme. A brief is paper.
