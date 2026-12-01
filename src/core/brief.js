// generateBrief: the one call that turns a trip profile into a finished
// traveller's brief. Everything below is pure — no DOM, no clock except for a
// missing start date, no network.

import { DATASET_AS_OF, getDestination, nearestDestination } from "./destinations.js";
import { normalizeProfile, deriveFacts } from "./profile.js";
import { applyRules, BUCKETS, PHASES, RULES } from "./rules.js";
import { generateItinerary, addDays, WEEKDAYS } from "./itinerary.js";

/** The shape version written into every brief and into saved state. */
export const BRIEF_VERSION = 1;

/** The one honesty line the interface must show. */
export const VERIFY_LINE =
  "Thị thực, giá cả và giờ mở cửa thay đổi liên tục. Mọi mục có dấu “cần xác minh” phải được kiểm tra lại với nguồn chính thức trước khi đặt vé.";

/**
 * Resolve the destination for a handoff. Honours an exact slug first, then a
 * coordinate, and says plainly when it had to fall back.
 * @param {{dest?: string, lat?: number, lon?: number}} input The incoming link values.
 * @returns {{destination: object|null, match: {kind: string, km: number|null, asked: string|null, note: string}}}
 *   `match.kind` is `"slug"`, `"proximity"`, `"proximity-fallback"` or `"default"`.
 * @example
 * resolveDestination({ dest: "kyoto-jp" }).match.kind;        // "slug"
 * resolveDestination({ lat: 35.6, lon: 139.7 }).match.kind;   // "proximity"
 */
export function resolveDestination(input = {}) {
  const asked = typeof input.dest === "string" && input.dest.trim() ? input.dest.trim().toLowerCase() : null;
  const exact = asked ? getDestination(asked) : null;
  if (exact) {
    return { destination: exact, match: { kind: "slug", km: null, asked, note: "Khớp đúng mã điểm đến." } };
  }
  const lat = Number(input.lat);
  const lon = Number(input.lon);
  const near = nearestDestination(lat, lon);
  if (near) {
    const kind = asked ? "proximity-fallback" : "proximity";
    const lead = asked
      ? `Không có “${asked}” trong dữ liệu, nên đã lấy điểm gần nhất theo toạ độ: `
      : "Đã lấy điểm gần nhất theo toạ độ: ";
    return {
      destination: near.destination,
      match: { kind, km: near.km, asked, note: `${lead}${near.destination.name}, cách khoảng ${near.km} km.` },
    };
  }
  if (asked) {
    return {
      destination: null,
      match: { kind: "unknown", km: null, asked, note: `Không có “${asked}” trong dữ liệu và không có toạ độ để tìm điểm gần nhất.` },
    };
  }
  return { destination: null, match: { kind: "default", km: null, asked: null, note: "Chưa chọn điểm đến." } };
}

/**
 * Generate a full brief.
 * @param {object} [input] A partial trip profile, as accepted by `normalizeProfile`,
 *   optionally with `lat` and `lon` so an unknown `dest` can fall back to the
 *   nearest destination in the dataset.
 * @returns {object} A brief: `{version, asOf, profile, destination, match, summary,
 *   phases, itinerary, resolutions, fired, counts, verify}`. Each phase holds
 *   `items`, and the preparation phase also holds `buckets` with real dates.
 * @throws {Error} When no destination can be resolved at all.
 * @example
 * const brief = generateBrief({ dest: "hoi-an-vn", days: 4, who: "family-young" });
 * brief.phases[0].buckets[0].items.length;
 */
export function generateBrief(input = {}) {
  const resolved = resolveDestination(input);
  if (!resolved.destination) {
    throw new Error(`generateBrief: ${resolved.match.note}`);
  }
  const profile = normalizeProfile({ ...input, dest: resolved.destination.slug });
  const facts = deriveFacts(profile);
  const { items, resolutions, fired } = applyRules(facts, RULES);
  const detailed = attachDetails(items, facts);
  const extras = datasetItems(facts);
  const all = dedupe([...detailed, ...extras]);
  const itinerary = generateItinerary(facts);

  const phases = PHASES.map((phase) => {
    const phaseItems = all.filter((item) => item.phase === phase.id);
    const block = { ...phase, items: phaseItems, count: phaseItems.length };
    if (phase.id === "prepare") {
      block.buckets = BUCKETS.map((bucket) => {
        const bucketItems = phaseItems.filter((item) => item.bucket === bucket.days);
        return {
          days: bucket.days,
          label: bucket.label,
          date: addDays(profile.start, -bucket.days),
          items: bucketItems,
          count: bucketItems.length,
        };
      });
    }
    if (phase.id === "daily") {
      block.days = itinerary.days;
      block.notes = itinerary.notes;
      // The day plan's unit of work is a day, not a checklist line.
      block.count = itinerary.days.length;
    }
    return block;
  });

  const indicative = all.filter((item) => item.tags.includes("cần xác minh")).map((item) => item.id);

  return {
    version: BRIEF_VERSION,
    asOf: DATASET_AS_OF,
    profile,
    destination: summariseDestination(facts.dest),
    match: resolved.match,
    summary: {
      days: profile.days,
      start: profile.start,
      end: addDays(profile.start, profile.days - 1),
      startWeekday: WEEKDAYS[new Date(`${profile.start}T00:00:00Z`).getUTCDay()],
      season: facts.climate,
      inBestSeason: facts.flags.inBestSeason,
      seasonNote: facts.dest.seasons.note,
      festivals: facts.festivals,
      visa: facts.visa,
      itineraryNotes: itinerary.notes,
    },
    phases,
    itinerary,
    resolutions,
    fired,
    counts: {
      total: all.length,
      byPhase: Object.fromEntries(phases.map((phase) => [phase.id, phase.count])),
      bySource: all.reduce((acc, item) => {
        acc[item.source] = (acc[item.source] ?? 0) + 1;
        return acc;
      }, {}),
      indicative: indicative.length,
      rulesFired: fired.length,
      rulesTotal: RULES.length,
    },
    indicative,
    verify: VERIFY_LINE,
  };
}

function summariseDestination(destination) {
  return {
    slug: destination.slug,
    name: destination.name,
    country: destination.country,
    iso2: destination.iso2,
    region: destination.region,
    lat: destination.lat,
    lon: destination.lon,
    tz: destination.tz,
    blurb: destination.blurb,
    languages: [...destination.languages],
    english: destination.english,
    dress: destination.dress,
    currency: { ...destination.currency },
    cards: destination.cards,
    plugs: [...destination.plugs],
    voltage: destination.voltage,
    water: destination.water,
    drive: destination.drive,
    emergency: { ...destination.emergency },
    costs: { ...destination.costs },
  };
}

function dedupe(items) {
  const seen = new Set();
  const kept = [];
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    kept.push(item);
  }
  return kept;
}

// Attach dataset lists to the rule items that are about them, so a rule stays
// short text and the specifics stay in the dataset.
function attachDetails(items, facts) {
  const destination = facts.dest;
  const needsBooking = destination.attractions
    .filter((attraction) => attraction.cost >= 2)
    .map((attraction) => `${attraction.name} — vé theo khung giờ hoặc phải đặt trước`);
  const details = {
    "culture-dress": destination.etiquette,
    "culture-laws": destination.laws,
    "departure-prohibited": destination.departure.prohibited,
    "departure-souvenirs": destination.departure.souvenirs.map((s) => `${s.name} — ${s.where}`),
    "book-ahead": needsBooking,
    "arrival-hospital": [destination.health.note],
    "off-season-warn": [`Tháng ${facts.trip.month}: cao khoảng ${facts.climate.high} °C, thấp khoảng ${facts.climate.low} °C, mức mưa ${facts.climate.rain}/4.`],
    "festival-book-early": facts.festivals.map((festival) => `${festival.name} — ${festival.note}`),
  };
  return items.map((item) => {
    const detail = details[item.id];
    return detail && detail.length ? { ...item, detail: [...detail] } : item;
  });
}

// Items that are pure dataset content rather than rule logic.
function datasetItems(facts) {
  const destination = facts.dest;
  const out = [];
  const push = (item) => out.push({ bucket: null, detail: null, conflict: null, ruleId: null, ...item });

  push({
    id: "arrival-route", phase: "arrival", title: "Đường từ sân bay vào trung tâm",
    why: "Chọn trước một phương án và biết giá tương đối của nó, để không phải quyết định khi vừa xuống máy bay.",
    when: "24 giờ đầu", priority: 98, tags: ["di chuyển", "cần xác minh"], source: "dataset",
    detail: destination.arrival.map((option) => `${option.mode} — khoảng ${option.minutes} phút, chi phí ${option.cost}. ${option.note}`),
  });
  push({
    id: "arrival-local-transport", phase: "arrival", title: "Cách đi lại trong {{dest.name}}".replace("{{dest.name}}", destination.name),
    why: "Biết trước phương tiện chính giúp chọn vị trí nơi ở và tính thời gian cho lịch mỗi ngày.",
    when: "24 giờ đầu", priority: 76, tags: ["di chuyển"], source: "dataset",
    detail: destination.transport.map((mode) => `${mode.name} — ${mode.note}`),
  });
  push({
    id: "arrival-costs", phase: "arrival", title: "Mức giá tham khảo tính theo đô-la Mỹ",
    why: `Các khoảng này là ước lượng trong dữ liệu nội bộ, cập nhật ${DATASET_AS_OF}, không phải giá niêm yết. Dùng để lập ngân sách, không dùng để trả giá.`,
    when: "24 giờ đầu", priority: 60, tags: ["tiền", "cần xác minh"], source: "dataset",
    detail: [
      `Bữa ăn đường phố: ${band(destination.costs.street)}`,
      `Bữa nhà hàng: ${band(destination.costs.restaurant)}`,
      `Đi lại một ngày: ${band(destination.costs.transportDay)}`,
      `Từ sân bay vào trung tâm: ${band(destination.costs.airportIn)}`,
      `Phòng mức trung bình một đêm: ${band(destination.costs.hotelMid)}`,
    ],
  });
  push({
    id: "culture-scams", phase: "culture", title: "Những kiểu lừa hay gặp ở đây",
    why: "Đây là các kiểu được ghi nhận riêng cho điểm đến này, không phải lời khuyên chung. Biết tên của chúng là đủ để không rơi vào.",
    when: "Suốt chuyến", priority: 90, tags: ["an toàn"], source: "dataset",
    detail: [...destination.scams],
  });
  push({
    id: "culture-food-care", phase: "culture", title: "Món cần để ý khi ăn",
    why: "Một vài món ở đây có thành phần sống hoặc dễ gây rối loạn tiêu hoá cho người mới tới.",
    when: "Suốt chuyến", priority: 68, tags: ["ăn uống", "sức khoẻ"], source: "dataset",
    detail: destination.dishes.filter((dish) => dish.careful).map((dish) => `${dish.name}: ${dish.careful}`),
  });
  push({
    id: "culture-health-note", phase: "culture", title: "Lưu ý sức khoẻ của điểm đến",
    why: destination.health.note,
    when: "Suốt chuyến", priority: 82, tags: ["sức khoẻ"], source: "dataset",
    detail: null,
  });

  return out.filter((item) => item.detail === null || item.detail === undefined || item.detail.length > 0);
}

function band([low, high]) {
  return `${low}–${high} USD (tham khảo)`;
}
