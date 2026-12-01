# 06 — Public API of `src/core`

Import the one module and you have the whole framework:

```js
import { generateBrief, toMarkdown } from "./src/core/index.js";

const brief = generateBrief({ dest: "kyoto-jp", days: 4, who: "couple" });
console.log(toMarkdown(brief));
```

Nothing in `src/core` touches the DOM, `window`, `document` or storage, so it runs in Node, a
browser, a worker or an edge runtime unchanged. Nothing here calls the network. Nothing mutates the
dataset.

Most callers need three functions: `generateBrief`, `toMarkdown` and `parseLink`. The rest is here
because the engine is meant to be taken apart.

---

## Data shapes

### `Destination` — one dataset entry

```js
{
  slug: "hoi-an-vn",            // <city-or-area>-<iso2>, the handoff contract
  name: "Hội An", country: "Việt Nam", iso2: "VN", region: "Đông Nam Á",
  lat: 15.88, lon: 108.33, tz: "UTC+7",
  blurb: "…",                   // one line for the chooser card
  languages: ["Tiếng Việt"], english: "limited" | "some" | "widely",
  currency: { code: "VND", name: "đồng" },
  cards: "cash-first" | "mixed" | "widely",
  costs: { street: [1.5, 4], restaurant: [8, 20], transportDay: [1, 6],
           airportIn: [12, 22], hotelMid: [25, 70] },   // bands; see 03-TASKS
  plugs: ["A", "C"], voltage: "220 V / 50 Hz",
  water: "unsafe" | "caution" | "safe",
  drive: "left" | "right", driveNote: "…",
  climate: { high: [12 numbers], low: [12 numbers], rain: [12 bands 0–4] },
  seasons: { best: [2,3,4,5,6,7], note: "…" },
  arrival: [{ mode, minutes, cost, note }],      // routes in from the airport
  taxiScam: "…",                // the trick run at this particular airport
  pass: { name, note } | null,  // a transit or sights pass, when one exists
  transport: [{ name, note }],
  attractions: [Attraction], dishes: [Dish],
  etiquette: ["…"], scams: ["…"], laws: ["…"],
  dress: "casual" | "modest" | "strict", religious: boolean,
  emergency: { police, fire, ambulance, note },
  health: { vaccines: ["…"], malaria: boolean, altitude: 1400,   // metres
            hospital: "…", note: "…" },
  visa: { vn, asean, eu, uk, us, anz, other },   // one note per origin region
  festivals: [{ name, from: [month, day], to: [month, day], lunar, note }],
  departure: { taxRefund, prohibited: ["…"],
               souvenirs: [{ name, where }], airportBuffer: 180 },  // minutes
}
```

`climate.high` and `climate.low` are typical monthly air temperatures in °C, January first.
`climate.rain` is a **0–4 wetness band, not millimetres**.

### `Attraction`

```js
{
  id: "pho-co-va-chua-cau",     // slugified from the name
  name: "Phố cổ và Chùa Cầu",
  kind: "street",               // one of KINDS
  minutes: 150,                 // typical visit length
  cost: 1,                      // band 0–3, 0 free
  best: "sáng" | "trưa" | "chiều" | "tối",
  indoor: false,                // true when it still works in heavy rain
  closed: null,                 // weekday usually closed, 0 Sun … 6 Sat, or null
  pos: [0, 0],                  // rough km from the city centre, for travel time
  tags: ["history", "photography", "markets"],
}
```

### `Dish`

```js
{ name: "Cao lầu", note: "…", careful: null,
  tags: ["pork"] }   // veg, vegan-able, pork, beef, shellfish, raw, nuts, spicy
```

### `Profile` — what the traveller tells the tool

```js
{
  dest: "hanoi-vn", start: "2026-07-10", days: 5,
  who: "solo" | "couple" | "family-young" | "family-teen" | "older" | "business" | "group",
  origin: "VN",                 // ISO-3166 alpha-2
  interests: ["food", "history"],          // from INTERESTS
  budget: "low" | "mid" | "high",
  mobility: "none" | "limited" | "wheelchair",
  diet: [],                     // from DIETS
  driving: false, passportMonths: 24,
  fallbacks: [],                // every field normalizeProfile had to change
}
```

### `Facts` — what rules read

```js
{
  profile, dest,                           // the Profile and the Destination
  trip:    { days, start, month, day, weekday, endMonth, endDay, who, budget,
             mobility, origin, originRegion, driving, passportMonths,
             interests, diet, pace },
  climate: { high, low, rain, label, score },      // for the travel month
  visa:    { route, note, region },
  festivals: [Festival],                   // those overlapping the trip
  flags:   { …58 booleans… },
}
```

`visa.route` is one of `visa-free`, `on-arrival`, `e-visa`, `required`, `check`.

### `Item` — one line of a brief

```js
{
  id: "passport-validity",
  phase: "prepare", bucket: 90,            // bucket is null outside `prepare`
  title: "Kiểm tra hộ chiếu còn hạn ít nhất sáu tháng sau ngày về",
  why: "…",                                // the reason, always present
  when: "90 ngày trước",                   // human label for the bucket
  priority: 98,                            // 0–100
  tags: ["giấy tờ"],                       // "cần xác minh" marks an indicative item
  source: "rule" | "dataset" | "default",
  conflict: null,                          // or one of the seven conflict keys
  ruleId: "passport-validity",             // which rule produced it
}
```

### `Rule`

A plain frozen object. `when` is a condition; omit it to mean "always".

```js
{
  id: "client-airport-lounge", phase: "arrival", bucket: null, priority: 55,
  when: { all: [{ has: ["trip.interests", "food"] }, { gte: ["trip.days", 3] }] },
  tags: ["khách hàng"], source: "rule", conflict: null,
  title: "Đặt bàn ở quán của đối tác tại {{dest.name}}",
  why: "…",
  items: [ … ],   // optional: several items from one rule, each overriding fields
}
```

---

## `brief.js`

### `generateBrief(input?) → Brief`

The one call. Takes a partial profile and returns a finished brief.

```js
const brief = generateBrief({ dest: "hoi-an-vn", days: 4, who: "family-young" });
brief.phases[0].buckets[0].items.length;
```

Returns:

```js
{
  version: 1, asOf: "2026-12-01",
  profile, destination,          // destination is a flat summary, not the full record
  match,                         // from resolveDestination — how the destination was found
  summary: { days, start, end, startWeekday, season, inBestSeason, seasonNote,
             festivals, visa, itineraryNotes },
  phases: [ { id, name, note, items, count,
              buckets?,          // `prepare` only: six dated countdown steps
              days?, notes? } ], // `daily` only: the itinerary
  itinerary, resolutions, fired,
  counts: { total, byPhase, bySource, indicative, rulesFired, rulesTotal },
  indicative,                    // ids of items tagged "cần xác minh"
  verify,                        // the one honesty line the interface must show
}
```

`input` also accepts `lat` and `lon`, so an unknown `dest` falls back to the nearest destination.
**Throws** `Error` when no destination can be resolved at all.

For `prepare`, `phase.count` is the number of items. For `daily`, it is the number of **days**,
because the unit of work there is a day and not a checklist line.

### `resolveDestination(input) → { destination, match }`

Slug first, then coordinate. `match.kind` is `"slug"`, `"proximity"`, `"proximity-fallback"`,
`"unknown"` or `"default"`, and `match.note` is a sentence in Vietnamese explaining what it did.

```js
resolveDestination({ dest: "kyoto-jp" }).match.kind;        // "slug"
resolveDestination({ lat: 35.6, lon: 139.7 }).match.kind;   // "proximity"
```

### `BRIEF_VERSION` · `VERIFY_LINE`

The shape version written into every brief and into saved state, and the honesty line about visas,
prices and opening hours that the interface is required to display.

---

## `profile.js`

### `normalizeProfile(input?) → Profile`

Clamps and fills. Trip length clamps to 1–30 days; `passportMonths` to 0–120; an unknown enum falls
back to a default. Every field it changed is named in `fallbacks`.

```js
normalizeProfile({ dest: "kyoto-jp", days: 99, who: "wizard" });
// days → 30, who → "couple", fallbacks → ["days", "who"]
```

**Throws** `TypeError` when `input` is given but is not an object.

### `deriveFacts(profile) → Facts`

Derives the 58 flags and the structured blocks. **Throws** `Error` on an unknown destination slug.

```js
deriveFacts(normalizeProfile({ dest: "bali-id", start: "2026-07-02" })).flags.wet;
```

### `classifyVisa(note) → string`

Reads a curated visa note into one of the five routes. Vague notes become `"check"` rather than a
guess.

### `PARTY_TYPES` · `BUDGET_BANDS` · `MOBILITY_LEVELS` · `DIETS` · `PACING`

The vocabularies, and the pacing table: `solo` 5 stops a day, `couple` 4, `family-teen` 4,
`family-young` 3, `older` 3, `group` 3, `business` 2.

---

## `rules.js`

### `applyRules(facts, rules?) → { items, resolutions, fired }`

Runs a rule set over a fact bag. **This is the extension seam**: pass your own array and the engine
scores it with no code change.

```js
const { items, resolutions, fired } = applyRules(facts);
```

- Items sharing a `conflict` key keep only the highest priority one. **Every loser is pushed to
  `resolutions`** as `{conflict, winner, loser, reason}` — there can be more than one per key, so
  filter rather than `find`.
- Identical ids collapse to the first occurrence.
- Output is sorted by phase order, then bucket, then descending priority.
- A malformed rule — null, or missing an `id` — is skipped.

**Throws** `TypeError` when `facts` is not an object.

### `evaluate(condition, facts) → boolean`

The condition language. Twelve forms:

| Form | Meaning |
|------|---------|
| `{ flag: "wet" }` | a flag in `facts.flags` |
| `{ not: cond }` | negation |
| `{ all: [cond, …] }` | every one holds (true on an empty list) |
| `{ any: [cond, …] }` | at least one holds (false on an empty list) |
| `{ truthy: "dest.pass" }` | a path is truthy; a non-empty array counts |
| `{ has: ["trip.interests", "food"] }` | an array at a path contains a value |
| `{ eq: ["trip.who", "solo"] }` | strict equality |
| `{ gte: […] }` `{ gt: […] }` `{ lte: […] }` `{ lt: […] }` | numeric comparison |
| `{ in: ["trip.who", ["solo", "couple"]] }` | value is in a list |

`undefined` and `true` both mean "always". **An unrecognised condition returns `false` rather than
throwing**, so one bad rule cannot break a brief.

### `fillTemplate(template, facts) → string`

Fills `{{dotted.path}}` from the fact bag. Arrays join with a comma; a missing value becomes an empty
string.

```js
fillTemplate("Ổ cắm {{dest.plugs}} — {{dest.voltage}}", facts);
```

### `readPath(source, path) → any`

Walks a dotted path and never throws on a missing branch. Returns `undefined` for a non-string path.

### `RULES` · `PHASES` · `BUCKETS`

The 89 built-in rules; the five phases in order (`prepare`, `arrival`, `daily`, `culture`,
`departure`), each `{id, name, note}`; and the six countdown buckets (90, 30, 14, 7, 2, 1 days), each
`{days, label}`.

---

## `itinerary.js`

### `generateItinerary(facts) → { days, unused, notes }`

The day plan. Each day is `{index, date, weekday, weekdayName, stops, …}` and each stop carries
`{id, name, kind, start, end, minutes, travelMinutes, costBand, indoor, best, tags, kmFromCentre}`.

`notes` is where the engine states what it filtered and why — limited mobility, young children, a
business trip, or a dataset that could not fill the days. **Throws** `TypeError` when the destination
has no `attractions`.

### `scoreAttraction(attraction, interests) → number`

Higher is a better fit. Rewards an interest-tag match.

### `travelMinutes(from, to) → number`

From two `[km, km]` positions, rounded up to the nearest five minutes. A plausible gap, not a routing
result.

### `addDays(iso, days) → string` · `clock(minutes) → string` · `WEEKDAYS`

`addDays` moves in UTC and crosses month and year ends. `clock` formats minutes-from-midnight as a
24-hour time and wraps past midnight.

---

## `destinations.js`

### `getDestination(slug) → Destination | null`

Forgiving about case and surrounding space, strict about content.

### `nearestDestination(lat, lon) → { destination, km } | null`

`null` for impossible coordinates. Deterministic for a point equidistant between two entries.

### `searchDestinations(query) → Destination[]`

Diacritic-insensitive over name, country and region. A blank query returns everything, in dataset
order.

### `seasonStrip(destination) → { month, label, score, high, rain }[]`

Twelve entries. `score` is 0–100 comfort; `label` is one of `lạnh`, `mát`, `dễ chịu`, `nóng`,
`rất nóng`, `mưa nhiều`. **Throws** `TypeError` when the destination has no `climate`.

### `festivalsInWindow(destination, from, to) → Festival[]`

`from` and `to` are `{month, day}`, 1-based. Handles a window that wraps the new year.

### `distanceKm(lat1, lon1, lat2, lon2) → number`

Great-circle kilometres, rounded.

### `slugify(text) → string`

Strips Vietnamese diacritics and collapses punctuation. `slugify("Hội An") === "hoi-an"`. Non-strings
give `""`.

### `originRegionOf(iso2) → string`

Maps a country code to one of the seven visa buckets. Unknown codes give `"other"`, the most
conservative.

### `DESTINATIONS` · `SLUGS` · `INTERESTS` · `KINDS` · `ORIGIN_REGIONS` · `DATASET_AS_OF` · `DATASET_NOTE`

The frozen dataset and its vocabularies. `DATASET_AS_OF` is the review date shown beside every
indicative figure.

---

## `link.js`

### `parseLink(search?) → { input, print, ignored }`

Accepts a query string with or without `?`, a bare fragment, a whole URL, or nothing. Returns
`input` shaped for `generateBrief`, and `ignored` naming what it did not understand so the interface
can say so.

```js
parseLink("?dest=kyoto-jp&days=4&who=family&interests=food,history&print=1");
// { input: { dest: "kyoto-jp", days: 4, who: "family-young", … }, print: true, ignored: [] }
```

`who` takes aliases: `family` and `kids` → `family-young`, `senior` → `older`, `tour` → `group`,
`pair` → `couple`. **A coordinate is only accepted as a pair** — half of one is ignored.

### `buildLink(profile, options?) → string`

The inverse, round-trip safe through `parseLink`. Returns a query string starting with `?`, or `""`.

### `LINK_KEYS`

All 14 accepted keys: `dest`, `lat`, `lon`, `days`, `from`, `who`, `interests`, `start`, `budget`,
`mobility`, `diet`, `driving`, `passport`, `print`.

---

## `export.js`

### `toMarkdown(brief, options?) → string`

A document a guide can hand over. `options.ticked` is a list of ids; ticked items render as `[x]`, so
a half-finished checklist exports as one. **Throws** `TypeError` when `brief.phases` is missing.

### `toJson(brief, options?) → string`

`options.ticked` embeds the ticks, `options.pretty` indents. Parses back with the same counts.
**Throws** `TypeError` when `brief` is not an object.

---

## `rng.js`

### `makeRng(seed) → { next, int, pick, shuffle }`

Seeded, so the same profile always produces the same brief. A string seed is hashed first. `shuffle`
returns a new array and leaves the input alone.

### `hashString(text) → number`

Stable unsigned 32-bit hash that spreads similar inputs apart.
