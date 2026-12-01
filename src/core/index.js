// The public surface of the engine. Import this one module and you have the
// whole framework; nothing here touches the DOM, so it runs in plain Node.
//
//   import { generateBrief, toMarkdown } from "./src/core/index.js";
//   const brief = generateBrief({ dest: "kyoto-jp", days: 4, who: "couple" });
//   console.log(toMarkdown(brief));

export {
  DATASET_AS_OF,
  DATASET_NOTE,
  DESTINATIONS,
  SLUGS,
  INTERESTS,
  KINDS,
  ORIGIN_REGIONS,
  distanceKm,
  festivalsInWindow,
  getDestination,
  nearestDestination,
  originRegionOf,
  searchDestinations,
  seasonStrip,
  slugify,
} from "./destinations.js";

export {
  BUDGET_BANDS,
  DIETS,
  MOBILITY_LEVELS,
  PACING,
  PARTY_TYPES,
  classifyVisa,
  deriveFacts,
  normalizeProfile,
} from "./profile.js";

export { BUCKETS, PHASES, RULES, applyRules, evaluate, fillTemplate, readPath } from "./rules.js";
export { WEEKDAYS, addDays, clock, generateItinerary, scoreAttraction, travelMinutes } from "./itinerary.js";
export { BRIEF_VERSION, VERIFY_LINE, generateBrief, resolveDestination } from "./brief.js";
export { LINK_KEYS, buildLink, parseLink } from "./link.js";
export { toJson, toMarkdown } from "./export.js";
export { hashString, makeRng } from "./rng.js";
