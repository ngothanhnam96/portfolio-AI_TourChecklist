# 04 — Testing

```bash
npm test     # node --test, 81 tests, no dependencies, no fixtures on disk
```

Three files, split by what they are responsible for rather than by source file:

| File | Tests | Covers |
|------|-------|--------|
| `tests/brief.test.js` | 39 | the profile, the link contract, the itinerary, the assembled brief, the exports |
| `tests/rules.test.js` | 23 | the condition language, the rule set's integrity, conflict resolution, the facts, the RNG |
| `tests/destinations.test.js` | 19 | the dataset's shape and the geo helpers |

Nothing is mocked, because there is nothing to mock: no network, no clock the engine depends on, no
storage below the interface layer.

## No fixtures on disk

Every input is built in the test from the real dataset. There is no `fixtures/` directory, no sample
JSON, no recorded output to drift out of date. A test that needs a trip writes
`factsFor({ dest: "cusco-pe", interests: ["trekking"], budget: "low", days: 6 })` and gets the real
thing.

The cost of that is what bit once already: a fixture chosen for one property can quietly acquire
another. Cusco in December was picked to be a trekking trip, and it is also `veryWet`, so a third
footwear rule fires. The test now asserts the whole set of losers rather than the first one. **When a
test uses a real destination, assert on sets, not on `find()`.**

## What the rule tests actually assert

- **The condition language, operator by operator.** `flag`, `not`, `all`, `any`, `truthy`, `has`,
  `eq`, `gte`, `gt`, `lte`, `lt`, `in`, each with a true and a false case. Plus the edge cases that
  matter: `undefined` and `true` mean always, nonsense returns false rather than throwing, and on an
  empty list `all` holds while `any` does not.
- **Rule-set integrity.** Every one of the 89 built-in rules has the fields the engine relies on.
  This is what catches a typo in a hand-written rule before it reaches a brief.
- **Conflict resolution, including the many-losers case.** The highest priority wins, every loser is
  recorded against the winner with a reason, and none of the losers survive into `items`.
- **Extensibility as a contract.** *"a custom rule object extends the engine with no code change"*
  passes a rule object in as data and asserts it fires and its template fills. This is the test that
  keeps the adapter seam honest — if it ever needs a code change to pass, the seam is gone.
- **Malformed input is survivable.** `null` and a rule with no `id` are skipped; the good rule in the
  same array still produces its item.
- **Fact derivation.** The plug, voltage and driving-side mismatches; the season and weather flags
  and a festival clash; the pacing table per party type; and a `TypeError` for a profile pointing at
  nothing.

## What the brief tests actually assert

- **Every destination produces a usable brief.** 29 slugs × 4 representative party types (`solo`,
  `family-young`, `older`, `business`) — 116 briefs, each asserted to hold **at least 30 items**, to
  fill all 5 requested itinerary days, and to carry a visa note longer than ten characters. This is
  the broadest net in the suite and the one that catches a dataset entry missing a block the rules
  read.
- **Determinism, by round-tripping.** `toJson(generateBrief(input))` must equal itself across two
  calls, and must *differ* when one profile field changes. The second half matters as much as the
  first — a brief that ignores the profile would pass the determinism test alone.
- **The itinerary's promises, one test each.** Pacing is respected (young children never get more
  than three stops; business gets two; solo gets five). A stop closed on that weekday never lands on
  it. Limited mobility removes the trail stops **and the plan says why**. Every day carries an indoor
  fallback. An itinerary longer than the dataset can fill leaves honest empty days rather than
  repeating.
- **Diet handled by severity.** A hard allergy and a soft preference are treated differently, not
  collapsed into one filter.
- **The brief's own honesty fields.** It carries its `asOf`, the verify line, a count of indicative
  items, and how many rules fired out of how many exist.
- **The link contract both ways.** `parseLink` reads the whole documented contract; it normalizes a
  diacritic slug and reports what it dropped; it accepts a full URL, a bare query or nothing;
  **it only accepts a coordinate pair, never half of one**; and `buildLink` round-trips back through
  `parseLink`.
- **The proximity fallback reaches the output.** An unknown slug with coordinates produces a brief
  whose `match` says it fell back and how far.

## Dataset integrity

Eight of the 19 dataset tests exist to stop a hand-edited entry from being subtly wrong:

- Between 24 and 30 destinations, slugs unique.
- Every slug matches the handoff contract `<area>-<iso2>`, so the companion tool's links cannot break.
- Every destination carries the full record the engine reads — a missing block fails here rather than
  at render time.
- `climate.high` and `climate.low` are twelve months long and **physically ordered**, so a high below
  its low is caught.
- Attractions use known kinds, known interest tags and a usable position.
- A visa note exists for all seven origin regions.
- Costs are two-ended bands, never single figures.
- The dataset records when it was reviewed.

## Interface copy

`no rule text uses an exclamation mark` walks all 89 rules and checks both `title` and `why`. It is a
one-line test for a house style rule that is otherwise impossible to hold by hand across 89 entries.

## No DOM

```js
test("the engine runs with no DOM: nothing here touched window or document", () => {
  assert.equal(typeof globalThis.window, "undefined");
  assert.equal(typeof globalThis.document, "undefined");
  assert.ok(generateBrief({ dest: "queenstown-nz", days: 3 }).counts.total > 0);
});
```

Node has no `window` or `document`, so this test is really an assertion that **no test file imports
`src/ui`**, and that nothing in `src/core` reaches for a browser global at module load. If the engine
ever acquires a DOM dependency, the whole suite fails to load and this test explains why.

`src/ui` has no automated tests. The interface is one render pass of string builders over plain data,
so the risk lives in the data, which is where the tests are. The checks below cover the rest.

## Manual checks

Before publishing:

- [ ] `npm start`, open the chooser. Search `hoi an`, `Hội An` and `HOIAN` — all three find Hội An.
- [ ] Open a brief. Tick items in two phases and confirm the rail's `done/total` and bars track.
- [ ] Reload. The ticks are still there.
- [ ] Save the trip, open a different destination, reopen the saved one from the rail.
- [ ] Check the resolutions panel lists something, and that the winner is in the sheet and the losers
      are not.
- [ ] A short trip (1–2 days): the empty countdown buckets are absent, not blank.
- [ ] A long trip (e.g. 14 days in Luang Prabang): the days past the dataset's reach say so.
- [ ] Limited mobility: the plan's note names the filter.
- [ ] Print mode, then the browser's print preview: five phases, each starting a new page.
- [ ] Export Markdown with half the boxes ticked and confirm the ticks are in the file.
- [ ] `?dest=atlantis-xx&who=wizard` — no coordinate to fall back to, so `generateBrief` throws.
      Confirm the interface returns to the chooser and prints `Không sinh được cẩm nang: …` with the
      engine's own sentence, rather than showing a blank screen.
- [ ] `?lat=15.88&lon=108.33` with no `dest` lands on Hội An and states the distance.
- [ ] Phone width: the rail collapses, the binder rings are gone, nothing overflows sideways.
- [ ] Tab through the chooser and a brief: focus is visible on every control.
