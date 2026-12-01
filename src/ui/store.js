// localStorage, validated. Everything here is the interface's business, not
// the engine's: the core never reads or writes storage.

const KEY = "tourchecklist.state.v1";
const VERSION = 1;
const LIMIT = 12;

const empty = () => ({ version: VERSION, activeId: null, trips: [] });

/**
 * Read the saved state. A missing, unparsable, wrong-version or malformed
 * payload gives a fresh empty state rather than throwing, so a bad write in an
 * old build cannot lock a traveller out of the tool.
 * @returns {{version: number, activeId: string|null, trips: object[]}} The state.
 * @example
 * const { trips } = loadState();
 */
export function loadState() {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (!raw) return empty();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || parsed.version !== VERSION) return empty();
    if (!Array.isArray(parsed.trips)) return empty();
    const trips = parsed.trips.filter(isTrip).slice(0, LIMIT);
    const activeId = trips.some((trip) => trip.id === parsed.activeId) ? parsed.activeId : (trips[0]?.id ?? null);
    return { version: VERSION, activeId, trips };
  } catch {
    return empty();
  }
}

function isTrip(trip) {
  return Boolean(
    trip && typeof trip === "object"
    && typeof trip.id === "string" && trip.id
    && trip.profile && typeof trip.profile === "object"
    && typeof trip.profile.dest === "string"
    && Array.isArray(trip.ticked),
  );
}

/**
 * Write the state back. Failures are swallowed: a private window with storage
 * blocked still works, it just forgets.
 * @param {object} state A state object as returned by {@link loadState}.
 * @returns {boolean} Whether the write went through.
 * @example
 * saveState({ ...state, activeId: trip.id });
 */
export function saveState(state) {
  try {
    const payload = {
      version: VERSION,
      activeId: state.activeId ?? null,
      trips: (state.trips ?? []).filter(isTrip).slice(0, LIMIT),
    };
    globalThis.localStorage?.setItem(KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

/**
 * Add or replace a saved trip and make it the active one.
 * @param {object} state The current state.
 * @param {{id?: string, name: string, profile: object, ticked?: string[]}} trip The trip to store.
 * @returns {object} A new state; the input is not mutated.
 * @example
 * const next = upsertTrip(state, { name: "Kyoto tháng tư", profile });
 */
export function upsertTrip(state, trip) {
  const id = trip.id ?? `trip-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const entry = {
    id,
    name: String(trip.name ?? "Chuyến chưa đặt tên").slice(0, 60),
    profile: trip.profile,
    ticked: [...new Set(trip.ticked ?? [])],
    savedAt: new Date().toISOString().slice(0, 10),
  };
  const others = (state.trips ?? []).filter((existing) => existing.id !== id);
  return { version: VERSION, activeId: id, trips: [entry, ...others].slice(0, LIMIT) };
}

/**
 * Remove a saved trip.
 * @param {object} state The current state.
 * @param {string} id The trip id to drop.
 * @returns {object} A new state.
 * @example
 * setState(removeTrip(state, "trip-abc"));
 */
export function removeTrip(state, id) {
  const trips = (state.trips ?? []).filter((trip) => trip.id !== id);
  return { version: VERSION, activeId: trips[0]?.id ?? null, trips };
}
