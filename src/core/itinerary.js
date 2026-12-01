// The day plan: a plausible itinerary built from the destination's own
// attractions, filtered by the traveller's interests and paced for who is
// going. Deterministic — the same profile always gives the same days.

import { makeRng } from "./rng.js";

/** Vietnamese weekday names, Sunday first to match `Date#getUTCDay`. */
export const WEEKDAYS = Object.freeze([
  "Chủ nhật", "Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy",
]);

const SLOT_ORDER = { "sáng": 0, "trưa": 1, "chiều": 2, "tối": 3 };

// Minutes of sightseeing a day, by party type. A day holds more than this on
// paper but not in practice, which is the whole point of pacing.
const DAY_BUDGET = {
  solo: 450, couple: 420, "family-young": 300, "family-teen": 390,
  older: 330, business: 210, group: 360,
};

// Dietary tags that rule a dish out, by need.
const DIET_BLOCKS = {
  vegetarian: ["pork", "beef", "shellfish"],
  vegan: ["pork", "beef", "shellfish", "veg-dairy"],
  halal: ["pork"],
  "allergy-nuts": ["nuts"],
  "allergy-shellfish": ["shellfish"],
};

/**
 * Add whole days to an ISO date string, in UTC so no time zone can shift it.
 * @param {string} iso A date as `YYYY-MM-DD`.
 * @param {number} days Days to add; may be negative.
 * @returns {string} The new date as `YYYY-MM-DD`.
 * @example
 * addDays("2026-04-12", 3); // "2026-04-15"
 */
export function addDays(iso, days) {
  const [y, m, d] = iso.split("-").map(Number);
  const next = new Date(Date.UTC(y, m - 1, d) + days * 86400000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}`;
}

/**
 * Format minutes past midnight as `HH:MM`.
 * @param {number} minutes Minutes from midnight.
 * @returns {string} A 24-hour clock time.
 * @example
 * clock(510); // "08:30"
 */
export function clock(minutes) {
  const total = Math.max(0, Math.round(minutes)) % (24 * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function distance(a, b) {
  const dx = a[0] - b[0];
  const dy = a[1] - b[1];
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Travel time between two in-city positions, in minutes. Assumes 22 km/h door
 * to door for short hops and 55 km/h once a trip leaves town, plus a fixed
 * ten minutes of getting in and out.
 * @param {[number, number]} from Position in km from the centre.
 * @param {[number, number]} to Position in km from the centre.
 * @returns {number} Minutes, rounded up to the nearest five.
 * @example
 * travelMinutes([0, 0], [8, 0]); // about 35
 */
export function travelMinutes(from, to) {
  const km = distance(from, to);
  const speed = km > 20 ? 55 : 22;
  const minutes = 10 + (km / speed) * 60;
  return Math.ceil(minutes / 5) * 5;
}

/**
 * Score an attraction against the traveller's interests. Zero means nothing in
 * common; the engine still uses unscored attractions to fill a thin day, but
 * says so in the day note.
 * @param {object} attraction An attraction record.
 * @param {string[]} interests Interest tags.
 * @returns {number} A score; higher is a better fit.
 * @example
 * scoreAttraction(attraction, ["food", "markets"]);
 */
export function scoreAttraction(attraction, interests) {
  const want = new Set(interests);
  let score = 0;
  for (const tag of attraction.tags) if (want.has(tag)) score += 10;
  if (attraction.cost === 0) score += 1;
  return score;
}

/**
 * Build the day plan.
 *
 * Pacing is a hard limit, not a suggestion: a family with young children gets
 * three stops and a shorter day, a business trip gets two. A stop more than
 * 20 km out takes the whole day on its own. Attractions closed on a day's
 * weekday are skipped for that day. Each day carries one indoor alternative
 * for bad weather and a short food list filtered by the dietary needs.
 *
 * @param {object} facts A fact bag from `deriveFacts`.
 * @returns {{days: object[], unused: object[], notes: string[]}}
 *   `days` are `{index, date, weekday, weekdayName, stops, minutes, food, rainPlan, note}`;
 *   `unused` are attractions the plan had no room for; `notes` are plain-language
 *   caveats about what the planner could not do.
 * @throws {TypeError} When `facts.dest.attractions` is missing.
 * @example
 * generateItinerary(facts).days[0].stops.map((stop) => stop.name);
 */
export function generateItinerary(facts) {
  const destination = facts?.dest;
  if (!destination || !Array.isArray(destination.attractions)) {
    throw new TypeError("generateItinerary: facts.dest.attractions is required");
  }
  const { trip, flags } = facts;
  const rng = makeRng(`${destination.slug}|${trip.start}|${trip.days}|${trip.who}|${trip.interests.join(",")}`);
  const notes = [];

  // 1. Filter out what this traveller cannot or should not do.
  let pool = destination.attractions.filter((attraction) => {
    if (flags.limitedMobility && (attraction.kind === "trail" || attraction.tags.includes("trekking"))) return false;
    if (flags.wheelchair && attraction.kind === "viewpoint" && attraction.minutes > 120) return false;
    if (flags.youngKids && attraction.minutes > 300) return false;
    if (flags.business && attraction.minutes > 240) return false;
    return true;
  });
  if (flags.limitedMobility) notes.push("Đã bỏ các điểm cần đi bộ đường mòn vì nhu cầu đi lại được khai trong hồ sơ.");
  if (flags.youngKids) notes.push("Đã bỏ các chuyến dài hơn năm giờ và giới hạn ba điểm mỗi ngày vì có trẻ nhỏ.");
  if (flags.business) notes.push("Lịch chỉ giữ hai điểm mỗi ngày cho chuyến công tác.");
  if (pool.length === 0) {
    pool = destination.attractions.slice();
    notes.push("Không còn điểm nào qua được bộ lọc, nên lịch dùng lại toàn bộ danh sách của điểm đến.");
  }

  // 2. Rank: interest fit first, then a seeded nudge so ties do not always
  //    resolve the same way for every traveller, then a longer visit first.
  const ranked = rng.shuffle(pool)
    .map((attraction) => ({ attraction, score: scoreAttraction(attraction, trip.interests) }))
    .sort((a, b) => b.score - a.score || b.attraction.minutes - a.attraction.minutes);

  const matched = ranked.filter((entry) => entry.score > 0);
  if (matched.length === 0) {
    notes.push("Không điểm nào ở đây khớp với sở thích đã chọn, nên lịch lấy những điểm chính của thành phố.");
  } else if (matched.length < trip.days) {
    notes.push(`Chỉ có ${matched.length} điểm khớp sở thích cho ${trip.days} ngày, nên vài ngày lấy thêm điểm chính của thành phố.`);
  }

  const pace = Math.max(1, trip.pace);
  const budget = DAY_BUDGET[trip.who] ?? 400;
  const remaining = ranked.map((entry) => entry.attraction);
  const used = new Set();
  const days = [];
  // The dish pool is shuffled once, so the rotation across days is a real
  // rotation and not a fresh draw each day.
  const menu = buildMenu(destination, facts, rng);

  for (let index = 0; index < trip.days; index += 1) {
    const date = addDays(trip.start, index);
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    const open = remaining.filter((a) => !used.has(a.id) && a.closed !== weekday);
    const chosen = [];

    const anchor = open[0];
    if (anchor) {
      chosen.push(anchor);
      used.add(anchor.id);
      const farAway = distance([0, 0], anchor.pos) > 20;
      if (!farAway) {
        let spent = anchor.minutes;
        let at = anchor.pos;
        while (chosen.length < pace) {
          const nearby = open
            .filter((a) => !used.has(a.id) && distance([0, 0], a.pos) <= 20)
            .sort((a, b) => travelMinutes(at, a.pos) - travelMinutes(at, b.pos))[0];
          if (!nearby) break;
          const cost = travelMinutes(at, nearby.pos) + nearby.minutes;
          if (spent + cost > budget) break;
          chosen.push(nearby);
          used.add(nearby.id);
          spent += cost;
          at = nearby.pos;
        }
      }
    }

    days.push(buildDay({ index, date, weekday, chosen, destination, facts, menu, used }));
  }

  const unused = destination.attractions.filter((a) => !used.has(a.id));
  return { days, unused, notes };
}

function buildDay({ index, date, weekday, chosen, destination, facts, menu, used }) {
  const ordered = [...chosen].sort(
    (a, b) => (SLOT_ORDER[a.best] ?? 1) - (SLOT_ORDER[b.best] ?? 1),
  );

  let cursor = facts.flags.youngKids || facts.flags.older ? 9 * 60 : 8 * 60 + 30;
  if (ordered.some((a) => a.best === "sáng" && a.tags.includes("photography"))) cursor = 8 * 60;
  let at = [0, 0];
  const stops = [];
  for (const attraction of ordered) {
    const travel = stops.length === 0 ? 15 : travelMinutes(at, attraction.pos);
    const start = cursor + travel;
    const end = start + attraction.minutes;
    stops.push({
      id: attraction.id,
      name: attraction.name,
      kind: attraction.kind,
      start: clock(start),
      end: clock(end),
      minutes: attraction.minutes,
      travelMinutes: travel,
      costBand: attraction.cost,
      indoor: attraction.indoor,
      best: attraction.best,
      tags: [...attraction.tags],
      kmFromCentre: Math.round(distance([0, 0], attraction.pos)),
    });
    cursor = end + (stops.length === 1 ? 45 : 20); // a real lunch after the first stop
    at = attraction.pos;
  }

  const minutes = stops.reduce((sum, stop) => sum + stop.minutes + stop.travelMinutes, 0);

  // One indoor fallback for a wet day: prefer somewhere not already in the plan.
  const indoorPool = destination.attractions.filter((a) => a.indoor && a.closed !== weekday);
  const fresh = indoorPool.filter((a) => !used.has(a.id));
  // Rotate, so a four-day trip does not name the same wet-weather stop daily.
  const spare = indoorPool.filter((a) => !chosen.includes(a));
  const fallback = fresh.length
    ? fresh[index % fresh.length]
    : (spare.length ? spare[index % spare.length] : null);
  const rainPlan = fallback
    ? { id: fallback.id, name: fallback.name, minutes: fallback.minutes, kind: fallback.kind }
    : null;

  const food = pickFood(menu, index);

  const closedToday = destination.attractions.filter((a) => a.closed === weekday);
  const noteParts = [];
  if (closedToday.length) {
    noteParts.push(`${WEEKDAYS[weekday]} thường đóng: ${closedToday.map((a) => a.name).join("; ")}.`);
  }
  if (stops.length === 1 && stops[0].kmFromCentre > 20) {
    noteParts.push("Điểm này ở xa trung tâm nên chiếm cả ngày.");
  }
  if (stops.length === 0) {
    noteParts.push("Dữ liệu điểm đến đã hết điểm phù hợp cho ngày này — nên giữ làm ngày nghỉ hoặc tự chọn thêm.");
  }

  return {
    index: index + 1,
    date,
    weekday,
    weekdayName: WEEKDAYS[weekday],
    stops,
    minutes,
    food: food.dishes,
    foodNote: food.note,
    rainPlan,
    note: noteParts.join(" "),
  };
}

function buildMenu(destination, facts, rng) {
  // Two kinds of block. A preference block (vegetarian, vegan, halal) can be
  // worked around when the dish has a meat-free version. An allergy cannot, so
  // those tags remove the dish outright.
  const soft = new Set();
  const hard = new Set();
  for (const need of facts.trip.diet) {
    const target = need.startsWith("allergy-") || need === "gluten-free" ? hard : soft;
    for (const tag of DIET_BLOCKS[need] ?? []) target.add(tag);
  }

  const allowed = destination.dishes.filter((dish) => {
    if (dish.tags.some((tag) => hard.has(tag))) return false;
    if (dish.tags.some((tag) => soft.has(tag))) {
      // A dish with a vegetarian or vegan version is still on the table.
      return dish.tags.includes("vegan-able") || dish.tags.includes("veg");
    }
    return true;
  });

  let note = null;
  let pool = allowed;
  if (pool.length === 0) {
    pool = destination.dishes;
    note = "Không món nào trong dữ liệu khớp nhu cầu ăn đã khai. Danh sách dưới đây là món của địa phương, hãy hỏi lại trước khi gọi.";
  } else if (allowed.length < destination.dishes.length) {
    note = `Đã bỏ ${destination.dishes.length - allowed.length} món không phù hợp nhu cầu ăn đã khai.`;
  }
  return { pool: rng.shuffle(pool), note };
}

function pickFood(menu, index) {
  const { pool, note } = menu;
  const dishes = [];
  const perDay = 2;
  for (let i = 0; i < perDay && pool.length; i += 1) {
    const dish = pool[(index * perDay + i) % pool.length];
    if (dish && !dishes.includes(dish)) dishes.push(dish);
  }
  return { dishes: dishes.map((dish) => ({ ...dish, tags: [...dish.tags] })), note };
}
