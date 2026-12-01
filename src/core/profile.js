// The trip profile: what the traveller tells the tool, and the flat set of
// facts the rule engine reads. Pure data in, pure data out — no DOM, no dates
// from the clock unless the caller leaves the start date out.

import { getDestination, originRegionOf, seasonStrip, festivalsInWindow, INTERESTS } from "./destinations.js";

/** Who is travelling. Drives pacing, packing and a number of safety rules. */
export const PARTY_TYPES = Object.freeze([
  "solo", "couple", "family-young", "family-teen", "older", "business", "group",
]);

/** Budget bands. */
export const BUDGET_BANDS = Object.freeze(["low", "mid", "high"]);

/** Mobility needs. */
export const MOBILITY_LEVELS = Object.freeze(["none", "limited", "wheelchair"]);

/** Dietary needs the engine understands. */
export const DIETS = Object.freeze([
  "vegetarian", "vegan", "halal", "allergy-nuts", "allergy-shellfish", "gluten-free",
]);

/** How many sights a day the engine will plan for each party type. */
export const PACING = Object.freeze({
  solo: 5, couple: 4, "family-young": 3, "family-teen": 4,
  older: 3, business: 2, group: 3,
});

const DEFAULTS = Object.freeze({
  dest: "hanoi-vn",
  start: null,
  days: 5,
  who: "couple",
  origin: "VN",
  interests: ["food", "history"],
  budget: "mid",
  mobility: "none",
  diet: [],
  driving: false,
  passportMonths: 24,
});

// Plug types and driving side by origin, for the adapter and driving rules.
// Only the common origins are listed; anything else falls back to the region.
const ORIGIN_PLUGS = {
  vn: ["A", "C"], th: ["A", "B", "C"], sg: ["G"], my: ["G"], id: ["C", "F"],
  ph: ["A", "B"], kh: ["A", "C", "G"], la: ["A", "B", "C", "E", "F"],
  jp: ["A", "B"], kr: ["C", "F"], cn: ["A", "C", "I"], in: ["C", "D", "M"],
  gb: ["G"], ie: ["G"], de: ["C", "F"], fr: ["C", "E"], es: ["C", "F"],
  it: ["C", "F", "L"], pt: ["C", "F"], nl: ["C", "F"], be: ["C", "E"],
  se: ["C", "F"], no: ["C", "F"], dk: ["C", "K"], fi: ["C", "F"], pl: ["C", "E"],
  cz: ["C", "E"], at: ["C", "F"], ch: ["C", "J"], gr: ["C", "F"], tr: ["C", "F"],
  us: ["A", "B"], ca: ["A", "B"], mx: ["A", "B"], br: ["C", "N"], pe: ["A", "B", "C"],
  au: ["I"], nz: ["I"], za: ["M", "N", "C"], ae: ["G", "C"], ma: ["C", "E"], np: ["C", "D", "M"],
};
const REGION_PLUGS = { vn: ["A", "C"], asean: ["A", "C", "G"], eu: ["C", "F"], uk: ["G"], us: ["A", "B"], anz: ["I"], other: [] };

const LEFT_HAND_DRIVE_ORIGINS = new Set([
  "gb", "ie", "au", "nz", "za", "th", "my", "sg", "id", "in", "jp", "np", "lk", "pk", "ke", "tz",
]);

// Origin countries whose mains supply is around 100–127 V, so a 230 V
// destination means checking the device label, and the other way round.
const LOW_VOLTAGE_ORIGINS = new Set(["us", "ca", "mx", "jp", "br", "tw", "ph"]);

/**
 * Clamp and fill a caller's trip profile. Unknown enum values fall back to a
 * sensible default and are listed in `fallbacks`, so an interface can say what
 * it had to change instead of failing silently.
 * @param {object} [input] Partial profile. Every field is optional.
 * @param {string} [input.dest] Destination slug.
 * @param {string|null} [input.start] Start date as `YYYY-MM-DD`. Null means today.
 * @param {number} [input.days] Trip length in days, clamped to 1–30.
 * @param {string} [input.who] One of {@link PARTY_TYPES}.
 * @param {string} [input.origin] Origin country ISO-3166 alpha-2 code.
 * @param {string[]} [input.interests] Tags from `INTERESTS`.
 * @param {string} [input.budget] One of {@link BUDGET_BANDS}.
 * @param {string} [input.mobility] One of {@link MOBILITY_LEVELS}.
 * @param {string[]} [input.diet] Tags from {@link DIETS}.
 * @param {boolean} [input.driving] Whether they will drive themselves.
 * @param {number} [input.passportMonths] Months of passport validity left at departure, 0–120.
 * @returns {object} A complete, validated profile with a `fallbacks` array.
 * @throws {TypeError} When `input` is given but is not an object.
 * @example
 * normalizeProfile({ dest: "kyoto-jp", days: 99, who: "wizard" });
 * // days clamped to 30, who falls back to "couple", both listed in fallbacks
 */
export function normalizeProfile(input = {}) {
  if (input === null || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("normalizeProfile: input must be an object");
  }
  const fallbacks = [];
  const pickEnum = (value, allowed, fallback, field) => {
    if (typeof value === "string" && allowed.includes(value)) return value;
    if (value !== undefined && value !== null && value !== "") fallbacks.push(field);
    return fallback;
  };

  const dest = typeof input.dest === "string" && getDestination(input.dest)
    ? getDestination(input.dest).slug
    : (input.dest ? (fallbacks.push("dest"), DEFAULTS.dest) : DEFAULTS.dest);

  let days = Number(input.days ?? DEFAULTS.days);
  if (!Number.isFinite(days)) {
    if (input.days !== undefined) fallbacks.push("days");
    days = DEFAULTS.days;
  }
  days = Math.max(1, Math.min(30, Math.round(days)));
  if (input.days !== undefined && Number(input.days) !== days && Number.isFinite(Number(input.days))) {
    fallbacks.push("days");
  }

  const start = parseStart(input.start, fallbacks);

  const interests = Array.isArray(input.interests)
    ? [...new Set(input.interests.filter((tag) => INTERESTS.includes(tag)))]
    : DEFAULTS.interests.slice();
  if (Array.isArray(input.interests) && interests.length === 0) interests.push(...DEFAULTS.interests);

  const diet = Array.isArray(input.diet)
    ? [...new Set(input.diet.filter((tag) => DIETS.includes(tag)))]
    : [];

  let passportMonths = Number(input.passportMonths ?? DEFAULTS.passportMonths);
  if (!Number.isFinite(passportMonths) || passportMonths < 0) {
    if (input.passportMonths !== undefined) fallbacks.push("passportMonths");
    passportMonths = DEFAULTS.passportMonths;
  }
  passportMonths = Math.min(120, Math.round(passportMonths));

  const origin = typeof input.origin === "string" && /^[A-Za-z]{2}$/.test(input.origin.trim())
    ? input.origin.trim().toUpperCase()
    : (input.origin ? (fallbacks.push("origin"), DEFAULTS.origin) : DEFAULTS.origin);

  return {
    dest,
    start,
    days,
    who: pickEnum(input.who, PARTY_TYPES, DEFAULTS.who, "who"),
    origin,
    interests,
    budget: pickEnum(input.budget, BUDGET_BANDS, DEFAULTS.budget, "budget"),
    mobility: pickEnum(input.mobility, MOBILITY_LEVELS, DEFAULTS.mobility, "mobility"),
    diet,
    driving: Boolean(input.driving),
    passportMonths,
    fallbacks: [...new Set(fallbacks)],
  };
}

function parseStart(value, fallbacks) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split("-").map(Number);
    if (m >= 1 && m <= 12 && d >= 1 && d <= 31) return value;
    fallbacks.push("start");
  } else if (value) {
    fallbacks.push("start");
  }
  const today = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${today.getUTCFullYear()}-${pad(today.getUTCMonth() + 1)}-${pad(today.getUTCDate())}`;
}

/**
 * Classify a visa note from the dataset into a route. The note itself is
 * always carried through to the brief; this is only so rules can branch.
 * @param {string} note A visa note in Vietnamese from the dataset.
 * @returns {"visa-free"|"on-arrival"|"e-visa"|"required"|"check"} The route.
 * @example
 * classifyVisa("Miễn thị thực ngắn hạn."); // "visa-free"
 */
export function classifyVisa(note) {
  const text = typeof note === "string" ? note.toLowerCase() : "";
  if (!text) return "check";
  if (/không cần thị thực|miễn thị thực|đương nhiên không cần/.test(text)) return "visa-free";
  if (/tại cửa khẩu/.test(text)) return "on-arrival";
  if (/e-visa|thị thực điện tử|cổng điện tử/.test(text)) return "e-visa";
  if (/cần thị thực|phải xin|xin trước|xin thị thực/.test(text)) return "required";
  return "check";
}

/**
 * Turn a normalized profile plus its destination into the flat fact bag the
 * rule engine reads. Everything a rule can branch on lives here, so rules stay
 * data and never touch the dataset directly.
 * @param {object} profile A profile from {@link normalizeProfile}.
 * @returns {object} Facts, with `dest`, `trip`, `climate`, `visa` and `flags`.
 * @throws {Error} When the profile's destination slug is not in the dataset.
 * @example
 * deriveFacts(normalizeProfile({ dest: "bali-id", start: "2026-07-02" })).flags.wet;
 */
export function deriveFacts(profile) {
  const destination = getDestination(profile.dest);
  if (!destination) throw new Error(`deriveFacts: unknown destination "${profile.dest}"`);

  const [year, month, day] = profile.start.split("-").map(Number);
  const startMs = Date.UTC(year, month - 1, day);
  const endMs = startMs + (profile.days - 1) * 86400000;
  const end = new Date(endMs);
  const endMonth = end.getUTCMonth() + 1;
  const endDay = end.getUTCDate();
  const weekday = new Date(startMs).getUTCDay();

  const strip = seasonStrip(destination);
  const monthRead = strip[month - 1];
  const inBest = destination.seasons.best.includes(month);
  const festivals = festivalsInWindow(destination, { month, day }, { month: endMonth, day: endDay });

  const originRegion = originRegionOf(profile.origin);
  const visaNote = destination.visa[originRegion] ?? destination.visa.other;
  const visaRoute = profile.origin.toLowerCase() === destination.iso2.toLowerCase()
    ? "visa-free"
    : classifyVisa(visaNote);

  const originPlugs = ORIGIN_PLUGS[profile.origin.toLowerCase()] ?? REGION_PLUGS[originRegion] ?? [];
  const plugShared = originPlugs.some((plug) => destination.plugs.includes(plug));
  const destLowVoltage = /1[02][0-9] V/.test(destination.voltage);
  const originLowVoltage = LOW_VOLTAGE_ORIGINS.has(profile.origin.toLowerCase());

  const diet = new Set(profile.diet);
  const interests = new Set(profile.interests);

  return {
    profile,
    dest: destination,
    trip: {
      days: profile.days,
      start: profile.start,
      month,
      day,
      weekday,
      endMonth,
      endDay,
      who: profile.who,
      budget: profile.budget,
      mobility: profile.mobility,
      origin: profile.origin,
      originRegion,
      driving: profile.driving,
      passportMonths: profile.passportMonths,
      interests: profile.interests,
      diet: profile.diet,
      pace: PACING[profile.who] ?? 4,
    },
    climate: {
      high: monthRead.high,
      low: destination.climate.low[month - 1],
      rain: monthRead.rain,
      label: monthRead.label,
      score: monthRead.score,
    },
    visa: { route: visaRoute, note: visaNote, region: originRegion },
    festivals,
    flags: {
      // documents and money
      visaFree: visaRoute === "visa-free",
      visaOnArrival: visaRoute === "on-arrival",
      eVisa: visaRoute === "e-visa",
      visaRequired: visaRoute === "required",
      visaUnclear: visaRoute === "check",
      needsEta: /giấy phép nhập cảnh điện tử|đăng ký điện tử|khai báo nhập cảnh/i.test(visaNote),
      passportThin: profile.passportMonths < 7,
      cashFirst: destination.cards === "cash-first",
      cardsWidely: destination.cards === "widely",
      // power
      plugMismatch: !plugShared,
      voltageMismatch: destLowVoltage !== originLowVoltage,
      // health and safety
      waterUnsafe: destination.water === "unsafe",
      waterCaution: destination.water === "caution",
      malaria: Boolean(destination.health.malaria),
      highAltitude: destination.health.altitude >= 2400,
      someAltitude: destination.health.altitude >= 1200 && destination.health.altitude < 2400,
      // transport
      driveSideFlip: profile.driving && LEFT_HAND_DRIVE_ORIGINS.has(profile.origin.toLowerCase()) !== (destination.drive === "left"),
      driving: profile.driving,
      hasPass: Boolean(destination.pass),
      // culture
      religiousSites: Boolean(destination.religious),
      dressStrict: destination.dress === "strict",
      dressModest: destination.dress === "modest" || destination.dress === "strict",
      englishLimited: destination.english === "limited",
      // season and weather
      hasFestival: festivals.length > 0,
      inBestSeason: inBest,
      wet: monthRead.rain >= 3,
      veryWet: monthRead.rain >= 4,
      hot: monthRead.high >= 31,
      veryHot: monthRead.high >= 36,
      cold: destination.climate.low[month - 1] <= 5,
      freezing: destination.climate.low[month - 1] <= 0,
      // party
      shortTrip: profile.days <= 3,
      longTrip: profile.days >= 10,
      withKids: profile.who === "family-young" || profile.who === "family-teen",
      youngKids: profile.who === "family-young",
      older: profile.who === "older",
      business: profile.who === "business",
      solo: profile.who === "solo",
      group: profile.who === "group",
      // mobility and diet
      limitedMobility: profile.mobility !== "none",
      wheelchair: profile.mobility === "wheelchair",
      vegetarian: diet.has("vegetarian") || diet.has("vegan"),
      vegan: diet.has("vegan"),
      halal: diet.has("halal"),
      allergyNuts: diet.has("allergy-nuts"),
      allergyShellfish: diet.has("allergy-shellfish"),
      glutenFree: diet.has("gluten-free"),
      anyAllergy: diet.has("allergy-nuts") || diet.has("allergy-shellfish") || diet.has("gluten-free"),
      // interests
      wantsBeaches: interests.has("beaches"),
      wantsDiving: interests.has("diving"),
      wantsTrekking: interests.has("trekking"),
      wantsReligious: interests.has("religious"),
      wantsMarkets: interests.has("markets"),
      wantsNightlife: interests.has("nightlife"),
      wantsPhotography: interests.has("photography"),
      wantsFood: interests.has("food"),
      budgetLow: profile.budget === "low",
      budgetHigh: profile.budget === "high",
    },
  };
}
