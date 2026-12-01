import assert from "node:assert/strict";
import test from "node:test";

import {
  BUCKETS,
  PHASES,
  SLUGS,
  addDays,
  buildLink,
  clock,
  generateBrief,
  generateItinerary,
  normalizeProfile,
  parseLink,
  resolveDestination,
  scoreAttraction,
  toJson,
  toMarkdown,
  travelMinutes,
  deriveFacts,
  getDestination,
} from "../src/core/index.js";

// ---------------------------------------------------------------- profile

test("normalizeProfile fills a complete profile from nothing", () => {
  const profile = normalizeProfile();
  assert.ok(getDestination(profile.dest));
  assert.match(profile.start, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(profile.days, 5);
  assert.deepEqual(profile.fallbacks, []);
});

test("normalizeProfile clamps the trip length and says it had to", () => {
  assert.equal(normalizeProfile({ days: 400 }).days, 30);
  assert.equal(normalizeProfile({ days: 0 }).days, 1);
  assert.equal(normalizeProfile({ days: -3 }).days, 1);
  assert.ok(normalizeProfile({ days: 400 }).fallbacks.includes("days"));
  assert.equal(normalizeProfile({ days: "seven" }).days, 5);
});

test("normalizeProfile falls back on unknown enum values and lists each field", () => {
  const profile = normalizeProfile({ who: "wizard", budget: "lavish", mobility: "flying", dest: "atlantis-xx" });
  assert.equal(profile.who, "couple");
  assert.equal(profile.budget, "mid");
  assert.equal(profile.mobility, "none");
  assert.equal(profile.dest, "hanoi-vn");
  for (const field of ["who", "budget", "mobility", "dest"]) {
    assert.ok(profile.fallbacks.includes(field), `missing ${field}`);
  }
});

test("normalizeProfile drops unknown interests and diets, keeping the good ones", () => {
  const profile = normalizeProfile({ interests: ["food", "astrology", "diving"], diet: ["vegan", "paleo"] });
  assert.deepEqual(profile.interests, ["food", "diving"]);
  assert.deepEqual(profile.diet, ["vegan"]);
});

test("normalizeProfile keeps a valid start date and replaces a broken one", () => {
  assert.equal(normalizeProfile({ start: "2026-04-12" }).start, "2026-04-12");
  const broken = normalizeProfile({ start: "12/04/2026" });
  assert.match(broken.start, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(broken.fallbacks.includes("start"));
  assert.ok(normalizeProfile({ start: "2026-13-40" }).fallbacks.includes("start"));
});

test("normalizeProfile refuses something that is not an object", () => {
  assert.throws(() => normalizeProfile("hanoi"), TypeError);
  assert.throws(() => normalizeProfile([1, 2]), TypeError);
  assert.throws(() => normalizeProfile(null), TypeError);
});

// ---------------------------------------------------------------- handoff

test("resolveDestination honours an exact slug", () => {
  const resolved = resolveDestination({ dest: "lisbon-pt" });
  assert.equal(resolved.destination.slug, "lisbon-pt");
  assert.equal(resolved.match.kind, "slug");
});

test("resolveDestination matches by proximity and says how far", () => {
  const resolved = resolveDestination({ lat: 41.4, lon: 2.2 });
  assert.equal(resolved.destination.slug, "barcelona-es");
  assert.equal(resolved.match.kind, "proximity");
  assert.ok(resolved.match.km < 30);
  assert.match(resolved.match.note, /gần nhất/);
});

test("an unknown slug with coordinates falls back and says so plainly", () => {
  const resolved = resolveDestination({ dest: "porto-pt", lat: 38.7, lon: -9.1 });
  assert.equal(resolved.destination.slug, "lisbon-pt");
  assert.equal(resolved.match.kind, "proximity-fallback");
  assert.match(resolved.match.note, /Không có “porto-pt”/);
  assert.ok(resolved.match.km >= 0);
});

test("an unknown slug with no coordinates admits it does not know", () => {
  const resolved = resolveDestination({ dest: "porto-pt" });
  assert.equal(resolved.destination, null);
  assert.equal(resolved.match.kind, "unknown");
  assert.throws(() => generateBrief({ dest: "porto-pt" }), /Không có/);
});

test("parseLink reads the whole documented contract", () => {
  const { input, print, ignored } = parseLink(
    "?dest=kyoto-jp&days=4&from=DE&who=family&interests=food,history&start=2026-04-02&budget=high&mobility=limited&diet=vegan&driving=1&passport=9&print=1",
  );
  assert.equal(input.dest, "kyoto-jp");
  assert.equal(input.days, 4);
  assert.equal(input.origin, "DE");
  assert.equal(input.who, "family-young");
  assert.deepEqual(input.interests, ["food", "history"]);
  assert.equal(input.start, "2026-04-02");
  assert.equal(input.budget, "high");
  assert.equal(input.mobility, "limited");
  assert.deepEqual(input.diet, ["vegan"]);
  assert.equal(input.driving, true);
  assert.equal(input.passportMonths, 9);
  assert.equal(print, true);
  assert.deepEqual(ignored, []);
});

test("parseLink normalizes a slug with diacritics and reports what it dropped", () => {
  const diacritics = parseLink("?dest=Hội An-VN");
  assert.equal(diacritics.input.dest, "hoi-an-vn");
  const messy = parseLink("?dest=hello&days=soon&who=robot&interests=food,astrology&diet=paleo&start=nope&budget=huge&lat=12");
  assert.equal(messy.input.dest, undefined);
  assert.deepEqual(messy.input.interests, ["food"]);
  for (const key of ["dest", "days", "who", "interests", "diet", "start", "budget", "lat/lon"]) {
    assert.ok(messy.ignored.includes(key), `missing ${key} in ${messy.ignored.join(",")}`);
  }
});

test("parseLink takes a whole URL, a bare query or nothing at all", () => {
  assert.equal(parseLink("https://example.test/path?dest=rome-it").input.dest, "rome-it");
  assert.equal(parseLink("dest=rome-it").input.dest, "rome-it");
  assert.deepEqual(parseLink("").input, {});
  assert.deepEqual(parseLink().input, {});
  assert.equal(parseLink("?print=yes").print, true);
  assert.equal(parseLink("?print=0").print, false);
});

test("parseLink only accepts a coordinate pair, never half of one", () => {
  assert.equal(parseLink("?lat=10&lon=20").input.lat, 10);
  assert.equal(parseLink("?lat=10").input.lat, undefined);
  assert.ok(parseLink("?lon=20").ignored.includes("lat/lon"));
});

test("buildLink round-trips through parseLink", () => {
  const profile = normalizeProfile({
    dest: "marrakech-ma", days: 6, start: "2026-03-10", who: "group",
    origin: "FR", interests: ["markets", "food"], budget: "low", mobility: "limited", diet: ["halal"], driving: true,
  });
  const link = buildLink(profile, { print: true });
  const parsed = parseLink(link);
  assert.equal(parsed.print, true);
  const again = normalizeProfile(parsed.input);
  for (const field of ["dest", "days", "start", "who", "origin", "budget", "mobility", "driving"]) {
    assert.deepEqual(again[field], profile[field], field);
  }
  assert.deepEqual(again.interests, profile.interests);
  assert.deepEqual(again.diet, profile.diet);
  assert.equal(buildLink({}), "");
});

// ---------------------------------------------------------------- itinerary

test("addDays moves in UTC and crosses month and year ends", () => {
  assert.equal(addDays("2026-04-12", 3), "2026-04-15");
  assert.equal(addDays("2026-04-30", 1), "2026-05-01");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-03-01", -1), "2026-02-28");
});

test("clock formats and wraps past midnight", () => {
  assert.equal(clock(510), "08:30");
  assert.equal(clock(0), "00:00");
  assert.equal(clock(1439), "23:59");
  assert.equal(clock(1440), "00:00");
  assert.equal(clock(-10), "00:00");
});

test("travelMinutes grows with distance and rounds to five", () => {
  const near = travelMinutes([0, 0], [1, 0]);
  const far = travelMinutes([0, 0], [40, 0]);
  assert.ok(far > near);
  assert.equal(near % 5, 0);
  assert.equal(far % 5, 0);
  assert.ok(travelMinutes([0, 0], [0, 0]) >= 10, "there is always a fixed overhead");
});

test("scoreAttraction rewards an interest match", () => {
  const attraction = { tags: ["food", "markets"], cost: 0 };
  assert.ok(scoreAttraction(attraction, ["food"]) > scoreAttraction(attraction, ["diving"]));
  assert.equal(scoreAttraction({ tags: ["history"], cost: 2 }, ["diving"]), 0);
});

test("pacing is respected: young children never get more than three stops", () => {
  const facts = deriveFacts(normalizeProfile({ dest: "rome-it", days: 6, who: "family-young", start: "2026-05-04", interests: ["history", "food"] }));
  const { days } = generateItinerary(facts);
  assert.equal(days.length, 6);
  for (const day of days) assert.ok(day.stops.length <= 3, `day ${day.index} had ${day.stops.length}`);
});

test("a business trip gets a short day and a solo trip a long one", () => {
  const base = { dest: "singapore-sg", days: 3, start: "2026-02-10", interests: ["food", "history", "markets", "nature"] };
  const business = generateItinerary(deriveFacts(normalizeProfile({ ...base, who: "business" })));
  const solo = generateItinerary(deriveFacts(normalizeProfile({ ...base, who: "solo" })));
  const count = (plan) => plan.days.reduce((sum, day) => sum + day.stops.length, 0);
  assert.ok(count(solo) > count(business), `${count(solo)} vs ${count(business)}`);
  for (const day of business.days) assert.ok(day.stops.length <= 2);
});

test("limited mobility removes the trail stops and the plan says why", () => {
  const facts = deriveFacts(normalizeProfile({ dest: "cape-town-za", days: 4, mobility: "wheelchair", interests: ["nature", "history"], start: "2026-11-02" }));
  const plan = generateItinerary(facts);
  for (const day of plan.days) {
    for (const stop of day.stops) assert.ok(!stop.tags.includes("trekking"), stop.name);
  }
  assert.ok(plan.notes.some((note) => note.includes("đường mòn")));
});

test("a stop closed on that weekday never lands on that day", () => {
  const facts = deriveFacts(normalizeProfile({ dest: "paris-fr", days: 7, who: "solo", start: "2026-05-04", interests: ["history", "food", "photography"] }));
  const { days } = generateItinerary(facts);
  const closedBy = new Map(getDestination("paris-fr").attractions.map((a) => [a.id, a.closed]));
  for (const day of days) {
    for (const stop of day.stops) {
      assert.notEqual(closedBy.get(stop.id), day.weekday, `${stop.name} on ${day.weekdayName}`);
    }
  }
});

test("every day carries an indoor fallback for bad weather", () => {
  const facts = deriveFacts(normalizeProfile({ dest: "amsterdam-nl", days: 4, start: "2026-11-10" }));
  const { days } = generateItinerary(facts);
  for (const day of days) {
    assert.ok(day.rainPlan, `day ${day.index} has no wet-weather plan`);
    assert.ok(day.rainPlan.name.length > 0);
  }
});

test("the food list honours a hard allergy and a soft preference differently", () => {
  const nuts = deriveFacts(normalizeProfile({ dest: "bali-id", days: 3, diet: ["allergy-nuts"], start: "2026-06-01" }));
  for (const day of generateItinerary(nuts).days) {
    for (const dish of day.food) assert.ok(!dish.tags.includes("nuts"), dish.name);
  }
  const halal = deriveFacts(normalizeProfile({ dest: "bali-id", days: 3, diet: ["halal"], start: "2026-06-01" }));
  for (const day of generateItinerary(halal).days) {
    for (const dish of day.food) {
      const porkWithVeg = dish.tags.includes("pork") && (dish.tags.includes("veg") || dish.tags.includes("vegan-able"));
      assert.ok(!dish.tags.includes("pork") || porkWithVeg, dish.name);
    }
  }
});

test("an itinerary longer than the dataset leaves honest empty days", () => {
  const facts = deriveFacts(normalizeProfile({ dest: "luang-prabang-la", days: 14, who: "solo", start: "2026-01-05" }));
  const { days } = generateItinerary(facts);
  assert.equal(days.length, 14);
  const empty = days.filter((day) => day.stops.length === 0);
  assert.ok(empty.length > 0, "a two-week trip should run out of listed sights");
  for (const day of empty) assert.match(day.note, /ngày nghỉ/);
});

test("generateItinerary refuses a destination with no attractions", () => {
  assert.throws(() => generateItinerary({ dest: {}, trip: {}, flags: {} }), TypeError);
  assert.throws(() => generateItinerary(null), TypeError);
});

// ---------------------------------------------------------------- the brief

test("a brief has all five phases, with the preparation countdown dated", () => {
  const brief = generateBrief({ dest: "hanoi-vn", days: 5, start: "2026-11-02", who: "couple", origin: "DE" });
  assert.deepEqual(brief.phases.map((phase) => phase.id), PHASES.map((phase) => phase.id));
  const prepare = brief.phases[0];
  assert.equal(prepare.buckets.length, BUCKETS.length);
  assert.equal(prepare.buckets[0].date, addDays("2026-11-02", -90));
  assert.equal(prepare.buckets.at(-1).date, addDays("2026-11-02", -1));
  assert.ok(prepare.buckets.reduce((sum, bucket) => sum + bucket.count, 0) === prepare.count);
});

test("every item in a brief has the documented shape", () => {
  const brief = generateBrief({ dest: "jaipur-in", days: 6, who: "family-teen", origin: "GB", interests: ["markets", "history"] });
  const items = brief.phases.flatMap((phase) => phase.items);
  assert.ok(items.length >= 30, `only ${items.length} items`);
  for (const item of items) {
    for (const key of ["id", "phase", "title", "why", "when", "priority", "tags", "source"]) {
      assert.ok(item[key] !== undefined, `${item.id} is missing ${key}`);
    }
    assert.ok(["rule", "dataset", "default"].includes(item.source), `${item.id}: ${item.source}`);
    assert.ok(Array.isArray(item.tags));
  }
  assert.equal(new Set(items.map((item) => item.id)).size, items.length, "ids must be unique");
});

test("every destination and party type produces a usable brief", () => {
  for (const slug of SLUGS) {
    for (const who of ["solo", "family-young", "older", "business"]) {
      const brief = generateBrief({ dest: slug, days: 5, who, start: "2026-03-15", origin: "VN", interests: ["food", "history", "nature"] });
      assert.ok(brief.counts.total >= 30, `${slug}/${who} only produced ${brief.counts.total}`);
      assert.equal(brief.itinerary.days.length, 5, slug);
      assert.ok(brief.summary.visa.note.length > 10, slug);
    }
  }
});

test("the same profile always produces the same brief", () => {
  const input = { dest: "prague-cz", days: 6, who: "group", start: "2026-05-20", origin: "VN", interests: ["history", "nightlife"] };
  assert.equal(toJson(generateBrief(input)), toJson(generateBrief(input)));
});

test("changing one field changes the brief", () => {
  const base = { dest: "prague-cz", days: 6, start: "2026-05-20", origin: "VN" };
  const solo = generateBrief({ ...base, who: "solo" });
  const family = generateBrief({ ...base, who: "family-young" });
  assert.notEqual(toJson(solo), toJson(family));
  assert.ok(solo.fired.includes("culture-solo-night"));
  assert.ok(family.fired.includes("pack-kids"));
});

test("a brief carries its as-of date, the verify line and a count of indicative items", () => {
  const brief = generateBrief({ dest: "dubai-ae", days: 4, origin: "VN" });
  assert.match(brief.asOf, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(brief.verify, /xác minh/);
  assert.ok(brief.counts.indicative > 0, "visa and price items must be marked indicative");
  for (const id of brief.indicative) {
    const item = brief.phases.flatMap((phase) => phase.items).find((entry) => entry.id === id);
    assert.ok(item.tags.includes("cần xác minh"), id);
  }
});

test("a brief reports how many rules fired out of how many exist", () => {
  const brief = generateBrief({ dest: "istanbul-tr", days: 5 });
  assert.ok(brief.counts.rulesFired > 0);
  assert.ok(brief.counts.rulesFired <= brief.counts.rulesTotal);
  assert.equal(brief.fired.length, brief.counts.rulesFired);
});

test("generateBrief carries a proximity match through to the brief", () => {
  const brief = generateBrief({ dest: "osaka-jp", lat: 34.7, lon: 135.5, days: 3 });
  assert.equal(brief.destination.slug, "kyoto-jp");
  assert.equal(brief.match.kind, "proximity-fallback");
  assert.ok(brief.match.km > 0);
});

// ---------------------------------------------------------------- export

test("toMarkdown writes the header, the phases and the ticked boxes", () => {
  const brief = generateBrief({ dest: "hoi-an-vn", days: 4, who: "family-young", start: "2026-03-02" });
  const markdown = toMarkdown(brief, { ticked: ["passport-validity"] });
  assert.match(markdown, /^# Cẩm nang Hội An — 4 ngày/);
  assert.ok(markdown.includes("- [x] **Kiểm tra hộ chiếu"));
  assert.ok(markdown.includes("- [ ] **"));
  for (const phase of PHASES) assert.ok(markdown.includes(`## ${phase.name}`), phase.name);
  assert.ok(markdown.includes("### Ngày 1 —"));
  assert.ok(markdown.endsWith("\n"));
});

test("toMarkdown refuses something that is not a brief", () => {
  assert.throws(() => toMarkdown({}), TypeError);
  assert.throws(() => toMarkdown(null), TypeError);
});

test("toJson parses back with the same counts and the ticks embedded", () => {
  const brief = generateBrief({ dest: "mexico-city-mx", days: 5, origin: "GB" });
  const parsed = JSON.parse(toJson(brief, { ticked: ["insurance-basic"] }));
  assert.equal(parsed.version, brief.version);
  assert.equal(parsed.counts.total, brief.counts.total);
  assert.deepEqual(parsed.ticked, ["insurance-basic"]);
  assert.equal(parsed.phases.length, PHASES.length);
  assert.ok(parsed.verify.length > 10);
  assert.ok(toJson(brief, { pretty: false }).length < toJson(brief).length);
  assert.throws(() => toJson(null), TypeError);
});

test("the engine runs with no DOM: nothing here touched window or document", () => {
  assert.equal(typeof globalThis.window, "undefined");
  assert.equal(typeof globalThis.document, "undefined");
  assert.ok(generateBrief({ dest: "queenstown-nz", days: 3 }).counts.total > 0);
});
