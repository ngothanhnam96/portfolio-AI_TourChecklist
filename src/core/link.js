// The handoff contract. portfolio-AI_GeoLens links in with exactly this, so
// the parser is deliberately forgiving: unknown values are dropped rather than
// rejected, and what was dropped is reported.

import { INTERESTS, slugify } from "./destinations.js";
import { PARTY_TYPES, BUDGET_BANDS, MOBILITY_LEVELS, DIETS } from "./profile.js";

/** Every query key the tool accepts. */
export const LINK_KEYS = Object.freeze([
  "dest", "lat", "lon", "days", "from", "who", "interests",
  "start", "budget", "mobility", "diet", "driving", "passport", "print",
]);

const WHO_ALIASES = {
  solo: "solo", single: "solo", one: "solo",
  couple: "couple", pair: "couple", two: "couple",
  family: "family-young", "family-young": "family-young", kids: "family-young",
  "family-teen": "family-teen", teens: "family-teen",
  older: "older", senior: "older", seniors: "older",
  business: "business", work: "business",
  group: "group", tour: "group",
};

/**
 * Parse a query string into something `generateBrief` accepts.
 *
 * Contract: `?dest=<city-or-area>-<iso2>` with lowercase ASCII and diacritics
 * stripped; `?lat=&lon=` as an alternative or a fallback; `?days=`, `?from=`
 * (origin country ISO-3166 alpha-2), `?who=`, `?interests=` (comma separated),
 * and `?print=1`. Also accepted: `?start=YYYY-MM-DD`, `?budget=`, `?mobility=`,
 * `?diet=`, `?driving=1`, `?passport=<months>`.
 *
 * @param {string} [search] A query string, with or without the leading `?`.
 *   A full URL also works.
 * @returns {{input: object, print: boolean, ignored: string[]}}
 *   `input` is the profile-shaped object; `ignored` names the keys or values
 *   that were not understood, so an interface can say so.
 * @example
 * parseLink("?dest=kyoto-jp&days=4&who=family&interests=food,history&print=1");
 * // { input: { dest: "kyoto-jp", days: 4, who: "family-young", ... }, print: true, ignored: [] }
 */
export function parseLink(search = "") {
  const ignored = [];
  const text = String(search ?? "");
  const query = text.includes("?") ? text.slice(text.indexOf("?") + 1) : text.replace(/^#/, "");
  const params = new URLSearchParams(query);
  const input = {};

  const dest = params.get("dest");
  if (dest) {
    const normalized = slugify(dest);
    if (/^[a-z0-9-]+-[a-z]{2}$/.test(normalized)) input.dest = normalized;
    else ignored.push("dest");
  }

  const lat = numberOr(params.get("lat"));
  const lon = numberOr(params.get("lon"));
  if (lat !== null && lon !== null) {
    input.lat = lat;
    input.lon = lon;
  } else if (params.has("lat") || params.has("lon")) {
    ignored.push("lat/lon");
  }

  const days = numberOr(params.get("days"));
  if (days !== null) input.days = days;
  else if (params.has("days")) ignored.push("days");

  const from = params.get("from");
  if (from && /^[A-Za-z]{2}$/.test(from.trim())) input.origin = from.trim().toUpperCase();
  else if (from) ignored.push("from");

  const who = params.get("who");
  if (who) {
    const mapped = WHO_ALIASES[who.trim().toLowerCase()];
    if (mapped && PARTY_TYPES.includes(mapped)) input.who = mapped;
    else ignored.push("who");
  }

  const interests = params.get("interests");
  if (interests) {
    const list = interests.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean);
    const good = list.filter((tag) => INTERESTS.includes(tag));
    if (good.length) input.interests = [...new Set(good)];
    if (good.length !== list.length) ignored.push("interests");
  }

  const start = params.get("start");
  if (start && /^\d{4}-\d{2}-\d{2}$/.test(start)) input.start = start;
  else if (start) ignored.push("start");

  pickOne(params, "budget", BUDGET_BANDS, input, "budget", ignored);
  pickOne(params, "mobility", MOBILITY_LEVELS, input, "mobility", ignored);

  const diet = params.get("diet");
  if (diet) {
    const list = diet.split(",").map((tag) => tag.trim().toLowerCase()).filter(Boolean);
    const good = list.filter((tag) => DIETS.includes(tag));
    if (good.length) input.diet = [...new Set(good)];
    if (good.length !== list.length) ignored.push("diet");
  }

  if (params.has("driving")) input.driving = isTrue(params.get("driving"));

  const passport = numberOr(params.get("passport"));
  if (passport !== null) input.passportMonths = passport;
  else if (params.has("passport")) ignored.push("passport");

  return { input, print: isTrue(params.get("print")), ignored: [...new Set(ignored)] };
}

/**
 * Build the query string for a profile, so a brief can be shared as a link.
 * Only fields that differ from the tool's defaults are written, which keeps
 * links short and readable.
 * @param {object} profile A profile from `normalizeProfile`.
 * @param {{print?: boolean}} [options] Set `print` to add `print=1`.
 * @returns {string} A query string starting with `?`, or an empty string.
 * @example
 * buildLink({ dest: "kyoto-jp", days: 4, who: "solo", interests: ["food"] });
 * // "?dest=kyoto-jp&days=4&who=solo&interests=food"
 */
export function buildLink(profile, options = {}) {
  const parts = [];
  if (profile.dest) parts.push(`dest=${profile.dest}`);
  if (profile.days) parts.push(`days=${profile.days}`);
  if (profile.start) parts.push(`start=${profile.start}`);
  if (profile.who) parts.push(`who=${profile.who}`);
  if (profile.origin) parts.push(`from=${profile.origin}`);
  if (profile.interests?.length) parts.push(`interests=${profile.interests.join(",")}`);
  if (profile.budget && profile.budget !== "mid") parts.push(`budget=${profile.budget}`);
  if (profile.mobility && profile.mobility !== "none") parts.push(`mobility=${profile.mobility}`);
  if (profile.diet?.length) parts.push(`diet=${profile.diet.join(",")}`);
  if (profile.driving) parts.push("driving=1");
  if (options.print) parts.push("print=1");
  return parts.length ? `?${parts.join("&")}` : "";
}

function pickOne(params, key, allowed, input, field, ignored) {
  const value = params.get(key);
  if (!value) return;
  const normalized = value.trim().toLowerCase();
  if (allowed.includes(normalized)) input[field] = normalized;
  else ignored.push(key);
}

function numberOr(value) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function isTrue(value) {
  return value === "1" || value === "true" || value === "yes";
}
