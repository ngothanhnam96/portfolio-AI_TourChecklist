import assert from "node:assert/strict";
import test from "node:test";

import {
  DATASET_AS_OF,
  DESTINATIONS,
  INTERESTS,
  KINDS,
  SLUGS,
  distanceKm,
  festivalsInWindow,
  getDestination,
  nearestDestination,
  originRegionOf,
  searchDestinations,
  seasonStrip,
  slugify,
} from "../src/core/destinations.js";

test("the dataset holds between 24 and 30 destinations with unique slugs", () => {
  assert.ok(DESTINATIONS.length >= 24 && DESTINATIONS.length <= 30, `got ${DESTINATIONS.length}`);
  assert.equal(new Set(SLUGS).size, SLUGS.length);
});

test("every slug follows the handoff contract <area>-<iso2>", () => {
  for (const destination of DESTINATIONS) {
    assert.match(destination.slug, /^[a-z0-9]+(-[a-z0-9]+)*-[a-z]{2}$/, destination.slug);
    assert.equal(destination.slug.slice(-2), destination.iso2.toLowerCase(), destination.slug);
  }
});

test("every destination carries the full record the engine reads", () => {
  const required = [
    "name", "country", "lat", "lon", "region", "tz", "blurb", "languages", "english",
    "currency", "cards", "costs", "plugs", "voltage", "water", "drive", "driveNote",
    "climate", "seasons", "arrival", "taxiScam", "transport", "attractions", "dishes",
    "etiquette", "scams", "laws", "dress", "emergency", "health", "visa", "festivals", "departure",
  ];
  for (const destination of DESTINATIONS) {
    for (const key of required) {
      assert.ok(destination[key] !== undefined && destination[key] !== "", `${destination.slug} is missing ${key}`);
    }
  }
});

test("climate arrays are twelve months long and physically ordered", () => {
  for (const { slug, climate } of DESTINATIONS) {
    assert.equal(climate.high.length, 12, slug);
    assert.equal(climate.low.length, 12, slug);
    assert.equal(climate.rain.length, 12, slug);
    for (let month = 0; month < 12; month += 1) {
      assert.ok(climate.low[month] <= climate.high[month], `${slug} month ${month + 1}`);
      assert.ok(climate.rain[month] >= 0 && climate.rain[month] <= 4, `${slug} rain band`);
    }
  }
});

test("attractions use known kinds, known interest tags and a usable position", () => {
  for (const destination of DESTINATIONS) {
    assert.ok(destination.attractions.length >= 6, destination.slug);
    const ids = destination.attractions.map((a) => a.id);
    assert.equal(new Set(ids).size, ids.length, `${destination.slug} has duplicate attraction ids`);
    for (const attraction of destination.attractions) {
      assert.ok(KINDS.includes(attraction.kind), `${destination.slug}: ${attraction.kind}`);
      assert.ok(attraction.tags.length > 0, attraction.name);
      for (const tag of attraction.tags) {
        assert.ok(INTERESTS.includes(tag) || tag === "viewpoint", `${attraction.name}: ${tag}`);
      }
      assert.equal(attraction.pos.length, 2, attraction.name);
      assert.ok(attraction.minutes >= 30, attraction.name);
      assert.ok(attraction.closed === null || (attraction.closed >= 0 && attraction.closed <= 6), attraction.name);
    }
  }
});

test("visa notes exist for every origin region", () => {
  for (const destination of DESTINATIONS) {
    for (const region of ["vn", "asean", "eu", "uk", "us", "anz", "other"]) {
      assert.ok(destination.visa[region]?.length > 10, `${destination.slug}.visa.${region}`);
    }
  }
});

test("the dataset has no price with fake precision", () => {
  // Costs are bands, never single figures, and never cents.
  for (const destination of DESTINATIONS) {
    for (const [key, band] of Object.entries(destination.costs)) {
      assert.ok(Array.isArray(band) && band.length === 2, `${destination.slug}.${key}`);
      assert.ok(band[0] < band[1], `${destination.slug}.${key} is not a band`);
    }
  }
});

test("slugify strips Vietnamese diacritics and collapses punctuation", () => {
  assert.equal(slugify("Hội An"), "hoi-an");
  assert.equal(slugify("Hà Nội, Việt Nam"), "ha-noi-viet-nam");
  assert.equal(slugify("  Đà  Nẵng  "), "da-nang");
  assert.equal(slugify(42), "");
  assert.equal(slugify(""), "");
});

test("getDestination is forgiving about case and space, strict about content", () => {
  assert.equal(getDestination(" KYOTO-JP ").name, "Kyoto");
  assert.equal(getDestination("atlantis-xx"), null);
  assert.equal(getDestination(null), null);
  assert.equal(getDestination(undefined), null);
});

test("distanceKm is symmetric, zero on itself and roughly right", () => {
  const hanoi = getDestination("hanoi-vn");
  const hoiAn = getDestination("hoi-an-vn");
  const forward = distanceKm(hanoi.lat, hanoi.lon, hoiAn.lat, hoiAn.lon);
  const back = distanceKm(hoiAn.lat, hoiAn.lon, hanoi.lat, hanoi.lon);
  assert.equal(forward, back);
  assert.ok(forward > 550 && forward < 700, `got ${forward}`);
  assert.equal(distanceKm(10, 20, 10, 20), 0);
});

test("nearestDestination finds the closest and rejects impossible coordinates", () => {
  const near = nearestDestination(35.0, 135.8);
  assert.equal(near.destination.slug, "kyoto-jp");
  assert.ok(near.km < 60);
  assert.equal(nearestDestination(999, 0), null);
  assert.equal(nearestDestination(0, 999), null);
  assert.equal(nearestDestination("a", "b"), null);
  assert.equal(nearestDestination(NaN, 0), null);
});

test("nearestDestination is deterministic for a point equidistant in the middle of nowhere", () => {
  const first = nearestDestination(0, 0);
  const second = nearestDestination(0, 0);
  assert.equal(first.destination.slug, second.destination.slug);
});

test("searchDestinations ignores diacritics and returns everything for a blank query", () => {
  assert.equal(searchDestinations("").length, DESTINATIONS.length);
  assert.equal(searchDestinations("   ").length, DESTINATIONS.length);
  assert.ok(searchDestinations("ha noi").some((d) => d.slug === "hanoi-vn"));
  assert.ok(searchDestinations("Nhật Bản").some((d) => d.slug === "kyoto-jp"));
  assert.deepEqual(searchDestinations("zzzzz"), []);
});

test("seasonStrip returns twelve scored months and labels the extremes", () => {
  const strip = seasonStrip(getDestination("dubai-ae"));
  assert.equal(strip.length, 12);
  assert.equal(strip[6].label, "rất nóng");
  for (const month of strip) {
    assert.ok(month.score >= 0 && month.score <= 100);
  }
  const iceland = seasonStrip(getDestination("reykjavik-is"));
  assert.ok(["lạnh", "mát", "mưa nhiều"].includes(iceland[0].label));
});

test("seasonStrip refuses a destination with no climate", () => {
  assert.throws(() => seasonStrip({ name: "nowhere" }), TypeError);
  assert.throws(() => seasonStrip(null), TypeError);
});

test("festivalsInWindow catches an overlap and ignores a miss", () => {
  const kyoto = getDestination("kyoto-jp");
  const gion = festivalsInWindow(kyoto, { month: 7, day: 14 }, { month: 7, day: 18 });
  assert.ok(gion.some((f) => f.name === "Gion Matsuri"));
  const quiet = festivalsInWindow(kyoto, { month: 2, day: 1 }, { month: 2, day: 5 });
  assert.equal(quiet.length, 0);
});

test("festivalsInWindow handles a festival window that wraps the new year", () => {
  const prague = getDestination("prague-cz");
  const christmas = festivalsInWindow(prague, { month: 1, day: 2 }, { month: 1, day: 4 });
  assert.ok(christmas.some((f) => f.name === "Chợ Giáng sinh"));
});

test("originRegionOf buckets known codes and falls back to other", () => {
  assert.equal(originRegionOf("VN"), "vn");
  assert.equal(originRegionOf("de"), "eu");
  assert.equal(originRegionOf("GB"), "uk");
  assert.equal(originRegionOf("ca"), "us");
  assert.equal(originRegionOf("NZ"), "anz");
  assert.equal(originRegionOf("ZZ"), "other");
  assert.equal(originRegionOf(7), "other");
});

test("the dataset records when it was reviewed", () => {
  assert.match(DATASET_AS_OF, /^\d{4}-\d{2}-\d{2}$/);
});
