import assert from "node:assert/strict";
import test from "node:test";

import { RULES, applyRules, evaluate, fillTemplate, readPath, BUCKETS, PHASES } from "../src/core/rules.js";
import { deriveFacts, normalizeProfile, classifyVisa, PACING } from "../src/core/profile.js";
import { hashString, makeRng } from "../src/core/rng.js";

const factsFor = (input) => deriveFacts(normalizeProfile(input));

test("readPath walks dots and never throws on a missing branch", () => {
  const source = { dest: { emergency: { police: "113" } } };
  assert.equal(readPath(source, "dest.emergency.police"), "113");
  assert.equal(readPath(source, "dest.nothing.here"), undefined);
  assert.equal(readPath(source, ""), undefined);
  assert.equal(readPath(source, 5), undefined);
});

test("evaluate handles every operator in the condition language", () => {
  const facts = { flags: { wet: true, hot: false }, trip: { days: 7, who: "solo", interests: ["food"] }, dest: { pass: null } };
  assert.equal(evaluate({ flag: "wet" }, facts), true);
  assert.equal(evaluate({ flag: "hot" }, facts), false);
  assert.equal(evaluate({ flag: "nope" }, facts), false);
  assert.equal(evaluate({ not: { flag: "hot" } }, facts), true);
  assert.equal(evaluate({ all: [{ flag: "wet" }, { eq: ["trip.who", "solo"] }] }, facts), true);
  assert.equal(evaluate({ all: [{ flag: "wet" }, { flag: "hot" }] }, facts), false);
  assert.equal(evaluate({ any: [{ flag: "hot" }, { flag: "wet" }] }, facts), true);
  assert.equal(evaluate({ gte: ["trip.days", 7] }, facts), true);
  assert.equal(evaluate({ gt: ["trip.days", 7] }, facts), false);
  assert.equal(evaluate({ lte: ["trip.days", 7] }, facts), true);
  assert.equal(evaluate({ lt: ["trip.days", 7] }, facts), false);
  assert.equal(evaluate({ in: ["trip.who", ["solo", "couple"]] }, facts), true);
  assert.equal(evaluate({ has: ["trip.interests", "food"] }, facts), true);
  assert.equal(evaluate({ has: ["trip.interests", "diving"] }, facts), false);
  assert.equal(evaluate({ truthy: "dest.pass" }, facts), false);
});

test("evaluate treats missing and true as always, and nonsense as false", () => {
  assert.equal(evaluate(undefined, {}), true);
  assert.equal(evaluate(true, {}), true);
  assert.equal(evaluate(false, {}), false);
  assert.equal(evaluate(null, {}), false);
  assert.equal(evaluate("wet", {}), false);
  assert.equal(evaluate({ nonsense: 1 }, {}), false);
  assert.equal(evaluate({ all: "not an array" }, {}), false);
});

test("evaluate on an empty list: all holds, any does not", () => {
  assert.equal(evaluate({ all: [] }, {}), true);
  assert.equal(evaluate({ any: [] }, {}), false);
});

test("fillTemplate substitutes paths, joins arrays and blanks what it cannot find", () => {
  const facts = { dest: { plugs: ["A", "C"], name: "Hà Nội" }, trip: { days: 5 } };
  assert.equal(fillTemplate("Ổ cắm {{dest.plugs}} ở {{dest.name}}", facts), "Ổ cắm A, C ở Hà Nội");
  assert.equal(fillTemplate("{{trip.days}} ngày", facts), "5 ngày");
  assert.equal(fillTemplate("[{{nope.nope}}]", facts), "[]");
  assert.equal(fillTemplate(null, facts), "");
});

test("every built-in rule has the fields the engine relies on", () => {
  const ids = new Set();
  const phaseIds = new Set(PHASES.map((phase) => phase.id));
  const bucketDays = new Set(BUCKETS.map((bucket) => bucket.days));
  for (const rule of RULES) {
    assert.ok(rule.id, "a rule has no id");
    assert.ok(!ids.has(rule.id), `duplicate rule id ${rule.id}`);
    ids.add(rule.id);
    assert.ok(phaseIds.has(rule.phase), `${rule.id}: phase ${rule.phase}`);
    assert.ok(rule.title && rule.why, rule.id);
    assert.ok(["rule", "dataset", "default"].includes(rule.source), `${rule.id}: ${rule.source}`);
    assert.ok(rule.priority >= 0 && rule.priority <= 100, rule.id);
    if (rule.phase === "prepare") assert.ok(bucketDays.has(rule.bucket), `${rule.id} needs a bucket`);
  }
  assert.ok(RULES.length >= 60, `only ${RULES.length} rules`);
});

test("no rule text uses an exclamation mark", () => {
  for (const rule of RULES) {
    assert.ok(!rule.title.includes("!"), rule.id);
    assert.ok(!rule.why.includes("!"), rule.id);
  }
});

test("applyRules refuses anything that is not a fact bag", () => {
  assert.throws(() => applyRules(null), TypeError);
  assert.throws(() => applyRules("facts"), TypeError);
});

test("applyRules fires the rules whose conditions hold and no others", () => {
  const facts = factsFor({ dest: "reykjavik-is", days: 7, who: "solo", origin: "VN", start: "2026-07-01" });
  const { fired, items } = applyRules(facts);
  assert.ok(fired.includes("passport-validity"));
  assert.ok(!fired.includes("passport-renew-now"), "passport is fine in this profile");
  assert.ok(items.every((item) => item.title.length > 0));
  assert.ok(items.length < RULES.length, "not every rule should fire for one trip");
});

test("a thin passport raises the urgent rule and wins the passport conflict", () => {
  const facts = factsFor({ dest: "kyoto-jp", passportMonths: 3 });
  const { fired, items } = applyRules(facts);
  assert.ok(fired.includes("passport-renew-now"));
  assert.ok(items.some((item) => item.id === "passport-renew-now"));
});

test("conflicts resolve by priority and every loser is recorded with a reason", () => {
  // Cusco in December is veryWet as well as a trekking trip, so three footwear
  // rules fire at once: pack-trek (84), pack-monsoon-shoes (70) and the
  // pack-walk-shoes default (60). One wins and both losers must be explained.
  const facts = factsFor({ dest: "cusco-pe", interests: ["trekking"], budget: "low", days: 6 });
  const { items, resolutions } = applyRules(facts);
  const footwear = resolutions.filter((entry) => entry.conflict === "footwear");

  assert.equal(footwear.length, 2, "both footwear losers should be recorded");
  assert.deepEqual(
    footwear.map((entry) => entry.loser).sort(),
    ["pack-monsoon-shoes", "pack-walk-shoes"],
  );
  for (const entry of footwear) {
    assert.equal(entry.winner, "pack-trek");
    assert.match(entry.reason, /ưu tiên/);
    assert.ok(!items.some((item) => item.id === entry.loser), `${entry.loser} should be dropped`);
  }
  assert.ok(items.some((item) => item.id === "pack-trek"));
});

test("a custom rule object extends the engine with no code change", () => {
  const facts = factsFor({ dest: "hanoi-vn", days: 5, interests: ["food"] });
  const custom = [{
    id: "client-airport-lounge",
    phase: "arrival",
    priority: 55,
    when: { all: [{ has: ["trip.interests", "food"] }, { gte: ["trip.days", 3] }] },
    tags: ["khách hàng"],
    source: "rule",
    title: "Đặt bàn ở quán của đối tác tại {{dest.name}}",
    why: "Quy tắc riêng của khách hàng, thêm vào bằng một đối tượng dữ liệu.",
  }];
  const { items, fired } = applyRules(facts, custom);
  assert.deepEqual(fired, ["client-airport-lounge"]);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, "Đặt bàn ở quán của đối tác tại Hà Nội");
  assert.equal(items[0].when, "24 giờ đầu");
});

test("applyRules skips a malformed rule instead of failing the brief", () => {
  const facts = factsFor({ dest: "hanoi-vn" });
  const { items } = applyRules(facts, [
    null,
    { phase: "prepare", title: "no id" },
    { id: "fine", phase: "culture", title: "Vẫn chạy", why: "Có id nên được dùng", priority: 10, source: "rule", tags: [] },
  ]);
  assert.equal(items.length, 1);
  assert.equal(items[0].id, "fine");
});

test("a rule producing several items gets them all, each with its own bucket", () => {
  const facts = factsFor({ dest: "hanoi-vn" });
  const { items } = applyRules(facts, [{
    id: "multi", phase: "prepare", bucket: 30, priority: 40, source: "rule", tags: [],
    title: "ignored", why: "ignored",
    items: [
      { id: "multi-a", title: "Mục A", why: "Lý do A", bucket: 90 },
      { id: "multi-b", title: "Mục B", why: "Lý do B" },
    ],
  }]);
  assert.deepEqual(items.map((item) => item.id), ["multi-a", "multi-b"]);
  assert.equal(items[0].bucket, 90);
  assert.equal(items[1].bucket, 30);
  assert.equal(items[0].ruleId, "multi");
});

test("items come out sorted by phase, then bucket, then priority", () => {
  const facts = factsFor({ dest: "istanbul-tr", days: 8, interests: ["history", "food"] });
  const { items } = applyRules(facts);
  const order = PHASES.map((phase) => phase.id);
  let lastPhase = -1;
  for (const item of items) {
    const index = order.indexOf(item.phase);
    assert.ok(index >= lastPhase, `${item.id} is out of phase order`);
    lastPhase = index;
  }
  const prepare = items.filter((item) => item.phase === "prepare" && item.bucket === 90);
  for (let i = 1; i < prepare.length; i += 1) {
    assert.ok(prepare[i - 1].priority >= prepare[i].priority, "priority order broke");
  }
});

test("classifyVisa reads the dataset notes into routes", () => {
  assert.equal(classifyVisa("Miễn thị thực ngắn hạn."), "visa-free");
  assert.equal(classifyVisa("Công dân Việt Nam không cần thị thực."), "visa-free");
  assert.equal(classifyVisa("Thị thực tại cửa khẩu, có thu phí."), "on-arrival");
  assert.equal(classifyVisa("Xin e-visa trước qua cổng chính thức."), "e-visa");
  assert.equal(classifyVisa("Cần thị thực Schengen; xin trước."), "required");
  assert.equal(classifyVisa("Hỏi lại."), "check");
  assert.equal(classifyVisa(""), "check");
  assert.equal(classifyVisa(null), "check");
});

test("deriveFacts reads the plug, voltage and driving-side mismatches", () => {
  const japanFromVietnam = factsFor({ dest: "kyoto-jp", origin: "VN", driving: true });
  assert.equal(japanFromVietnam.flags.plugMismatch, false, "Việt Nam and Japan share type A");
  assert.equal(japanFromVietnam.flags.voltageMismatch, true, "220 V against 100 V");
  assert.equal(japanFromVietnam.flags.driveSideFlip, true, "right-hand traffic to left");

  const japanFromUs = factsFor({ dest: "kyoto-jp", origin: "US", driving: true });
  assert.equal(japanFromUs.flags.voltageMismatch, false, "both are low voltage");

  const londonerInLondonStyle = factsFor({ dest: "singapore-sg", origin: "GB", driving: true });
  assert.equal(londonerInLondonStyle.flags.driveSideFlip, false, "both drive on the left");
  assert.equal(londonerInLondonStyle.flags.plugMismatch, false, "both use type G");
});

test("deriveFacts derives the season, the weather flags and any festival clash", () => {
  const monsoon = factsFor({ dest: "hoi-an-vn", start: "2026-10-05", days: 5 });
  assert.equal(monsoon.flags.veryWet, true);
  assert.equal(monsoon.flags.inBestSeason, false);

  const gion = factsFor({ dest: "kyoto-jp", start: "2026-07-15", days: 3 });
  assert.equal(gion.flags.hasFestival, true);
  assert.ok(gion.festivals.some((festival) => festival.name === "Gion Matsuri"));

  const winter = factsFor({ dest: "seoul-kr", start: "2026-01-10", days: 4 });
  assert.equal(winter.flags.freezing, true);
  assert.equal(winter.flags.cold, true);
});

test("deriveFacts uses the pacing table for the party type", () => {
  for (const [who, pace] of Object.entries(PACING)) {
    assert.equal(factsFor({ dest: "rome-it", who }).trip.pace, pace);
  }
});

test("deriveFacts refuses a profile pointing at nothing", () => {
  assert.throws(() => deriveFacts({ dest: "nowhere-zz", start: "2026-01-01", days: 3, who: "solo", origin: "VN", interests: [], diet: [], budget: "mid", mobility: "none", driving: false, passportMonths: 12 }), /unknown destination/);
});

test("makeRng is deterministic, and two seeds differ", () => {
  const a = makeRng("seed-one");
  const b = makeRng("seed-one");
  const c = makeRng("seed-two");
  const draw = (rng) => [rng.next(), rng.int(100), rng.pick([1, 2, 3, 4, 5])];
  assert.deepEqual(draw(a), draw(b));
  assert.notDeepEqual(draw(makeRng("seed-one")), draw(c));
  assert.equal(makeRng(0).int(0), 0);
  assert.equal(makeRng("x").pick([]), undefined);
});

test("makeRng shuffle keeps every element and leaves the input alone", () => {
  const source = [1, 2, 3, 4, 5, 6, 7, 8];
  const shuffled = makeRng("shuffle").shuffle(source);
  assert.deepEqual([...shuffled].sort((x, y) => x - y), source);
  assert.deepEqual(source, [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(makeRng("x").shuffle("not an array"), []);
});

test("hashString is stable and spreads similar inputs apart", () => {
  assert.equal(hashString("hanoi-vn"), hashString("hanoi-vn"));
  assert.notEqual(hashString("hanoi-vn"), hashString("hanoi-vo"));
});
