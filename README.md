# 🧭 Cẩm Nang Điểm Đến — TourChecklist

An original browser engine that turns **a destination and a trip profile into a complete traveller's
brief**, and shows which rule produced every line.

The unit of the product is not a packing list. It is the whole life of a trip, in five phases that
never mix:

| Phase | When | What it holds |
|-------|------|---------------|
| **Chuẩn bị** — Prepare | 90 → 1 days before | passport, visa, vaccines, insurance, SIM, plug adapters, and a packing list derived from the month's climate and the chosen activities |
| **Khi tới** — Arrival | first 24 hours | the route in from the airport, the taxi trick that is actually run *at that airport*, money, transit passes |
| **Mỗi ngày** — Daily | day 1 → n | a dated itinerary built from the destination's attractions, filtered by interest, paced to who is travelling, with a wet-weather alternative every day |
| **Văn hoá và an toàn** — Culture and safety | throughout | dress, etiquette, the local scams, emergency numbers, the laws visitors break by accident |
| **Trước khi về** — Departure | last day | tax refunds, what may not leave the country, what is worth buying and where, when to leave for the airport |

Behind it: **27 destinations** in 26 countries, **89 declarative rules**, and **58 derived facts**
per trip. Rules are plain data, so a new one needs no code.

Zero dependencies, no build step, no network calls at runtime, no image or font files. The world
map, the 43 icons and the season strips are all drawn in code.

**Live:** https://ngothanhnam96.github.io/portfolio-AI_TourChecklist/

---

## What it can and cannot do

This matters more than the feature list, so it comes first.

**It can**

- Derive 58 facts from a destination record and a trip profile — visa route for that *origin*, plug
  and voltage mismatch, driving-side flip, water safety, altitude, malaria, dress code, the season
  band for the travel month, festival clashes, party pacing, diet and mobility needs — and fire 89
  rules against them.
- Resolve contradictions and **show its working**. When trekking boots, monsoon sandals and the
  default walking shoes all qualify, the highest priority wins and every loser is listed with the
  reason it lost, on screen, under "Bộ quy tắc đã quyết gì".
- Build a dated day plan that respects pacing (2 stops a day for a business trip, 3 with young
  children, 5 for a solo traveller), skips an attraction on the weekday it closes, drops trail stops
  when mobility is limited and **says in writing that it did**, and keeps an indoor fallback for
  every day.
- Count a half-finished checklist, save up to 12 trips to `localStorage`, and export the brief as
  Markdown with the ticks preserved, or as JSON.
- Say plainly when it does not know: an unknown destination slug with no coordinate, an itinerary
  longer than the dataset can fill, a visa note too vague to classify.

**It cannot**

- **Tell you the real visa rule.** The visa note is a curated sentence per origin region, classified
  into one of five routes. It carries `asOf` and every item built from it is marked *cần xác minh*
  (needs verification). It is a prompt to check, not an answer.
- **Price anything.** The dataset carries cost *bands* per destination (`street`, `restaurant`,
  `transportDay`, `airportIn`, `hotelMid`), and a test asserts every one is a two-ended band rather
  than a single figure. They reach `brief.destination.costs` and so appear in the JSON export, but
  **no rule reads them and no screen shows them**, and the unit they are expressed in is recorded
  nowhere. See [docs/03-TASKS.md](docs/03-TASKS.md).
- **Know opening hours, prices or festival dates that move.** A lunar-calendar festival is stored as
  an approximate window, not a date.
- **Cover anywhere outside the 27 destinations.** There is no fallback that invents a brief for a
  city it has never heard of. It offers the nearest destination it does have, with the distance, or
  admits it has nothing.
- **Replace a guide.** It produces what a good guide would write down. Someone still has to check it.

The dataset is **curated built-in data, not live data**, reviewed `2026-11-30`, and the interface
says so in the footer of every brief.

### The seam for a real data source

`applyRules(facts, rules)` takes the rule set as an argument, and a rule is a plain object. An
adapter backed by a real visa API or a live pricing feed can produce items in the same shape, and the
whole interface keeps working — the test *"a custom rule object extends the engine with no code
change"* pins that contract. **No such adapter ships here, and nothing in this repository calls a
network service.** There is no `fetch` in the engine or the interface.

---

## Run it

```bash
npm start        # static server on http://127.0.0.1:5341 (honours PORT)
npm test         # node --test, 81 tests, no dependencies
```

No install step — there are no dependencies to install. Opening `index.html` from the filesystem
will not work, because the interface is an ES module; use `npm start`.

---

## The interface

Two screens.

**The chooser** lists all 27 destinations with a search that ignores diacritics (`hoi an`, `Hội An`
and `HOIAN` all match), a twelve-month season strip on every card, and a locator map drawn in code
from a list of coordinate cells. The map says of itself that it is a locator diagram, not an accurate
geographic map.

**The brief** is a sheet in a guide's working folder: a phase rail on the left with a per-phase
`done/total` count, the sheet itself in the middle, and a folio on the right with the destination's
facts, the export buttons and the save button. The preparation phase renders as a dated countdown
(90, 30, 14, 7, 2, 1 days before, with the real calendar date for each); the daily phase renders as
day cards with times.

### Deep links

The whole profile travels in the query string, so a brief is a link you can send:

```
?dest=kyoto-jp&days=4&who=family&interests=food,history&from=VN&start=2026-04-02&print=1
```

All 14 keys are `dest`, `lat`, `lon`, `days`, `from`, `who`, `interests`, `start`, `budget`,
`mobility`, `diet`, `driving`, `passport`, `print`. The parser is deliberately forgiving: `who=family`
and `who=kids` both resolve to `family-young`, unknown values are dropped rather than rejected, and
what was dropped is reported so the interface can say so. `?phase=daily` additionally deep-links to
one phase, which is an interface convenience and not part of the handoff contract.

### The companion hand-off

[portfolio-AI_GeoLens](https://github.com/ngothanhnam96/portfolio-AI_GeoLens) works out where a
photograph was taken. It hands over to this tool with the same slug contract:

```
https://ngothanhnam96.github.io/portfolio-AI_TourChecklist/?dest=<slug>&lat=<lat>&lon=<lon>
```

Both tools share the slug form `<city-or-area>-<iso2>` — lowercase ASCII, diacritics stripped. **When
the slug is unknown, this tool falls back to the nearest destination by coordinate and says in the
brief how far away it had to go**, rather than failing or pretending.

---

## Layout

```
src/core/          the engine — no DOM, no globals, deterministic, importable in Node
  destinations.js  the curated dataset (plain data): 27 destinations, 216 attractions,
                   135 dishes, 77 festivals, 77 scams, 108 etiquette notes, 80 laws
  profile.js       normalizeProfile and deriveFacts — the 58 flags the rules read
  rules.js         the condition language, the 89 built-in rules, conflict resolution
  itinerary.js     the day plan: pacing, travel time, closures, wet-weather fallback
  brief.js         the one call that assembles a finished brief
  link.js          the handoff contract, parse and build, in one place
  export.js        Markdown and JSON, with the ticks preserved
  rng.js           seeded, so the same profile always gives the same brief
  index.js         the public surface — import this one module
src/ui/            the reference interface — swap it, the engine is unchanged
docs/              spec, design, tasks, testing, deploy, and the public API
```

The public API of `src/core`, every exported function, its arguments, its return shape, its error
cases and a copy-paste example, is in **[docs/06-API.md](docs/06-API.md)**.

## Honesty notes

- **Rules are not advice, and the interface never hides the machinery.** Every item carries its
  `source`: `rule` for engine logic, `dataset` for a fact lifted from the destination record, and
  `default` for general travel practice that is not specific to the place. A brief also reports how
  many rules fired out of how many exist, so a thin result looks thin.
- **Everything that moves is marked.** Items built from visa notes, prices or opening hours carry the
  tag *cần xác minh*, and the count of them sits at the top of the brief next to the one honesty line
  the interface must always show.
- **The same profile always produces the same brief.** The RNG is seeded from the profile and there
  is no clock in the engine except to fill a missing start date. A test asserts this.
- **Pacing changes are stated, not silent.** When the engine drops stops for mobility, young children
  or a business trip, the day plan carries a note in Vietnamese saying which filter removed what.
- The `daily` phase has **no rules** — it comes entirely from the itinerary generator. The other
  four phases hold all 89.

## Licence

MIT © ngothanhnam96
