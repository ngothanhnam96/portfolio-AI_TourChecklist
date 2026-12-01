// A tiny seeded random number generator, so the same trip profile always
// produces the same brief. Nothing in the engine calls Math.random.

/**
 * Hash a string into a 32-bit unsigned integer (FNV-1a). Used to turn a trip
 * profile into a seed.
 * @param {string} text Any text.
 * @returns {number} An unsigned 32-bit integer.
 * @example
 * hashString("hanoi-vn|5|solo"); // a stable number for that trip
 */
export function hashString(text) {
  let hash = 0x811c9dc5;
  const source = typeof text === "string" ? text : String(text);
  for (let index = 0; index < source.length; index += 1) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/**
 * Create a deterministic generator (mulberry32).
 * @param {number|string} seed A number, or any string which is hashed first.
 * @returns {{next: () => number, int: (n: number) => number, pick: <T>(items: T[]) => T|undefined, shuffle: <T>(items: T[]) => T[]}}
 *   `next` returns a float in [0, 1); `int(n)` an integer in [0, n); `pick`
 *   one item; `shuffle` a new shuffled array. The input array is never mutated.
 * @example
 * const rng = makeRng("kyoto-jp|4");
 * rng.int(10); // the same number every run
 */
export function makeRng(seed) {
  let state = (typeof seed === "number" ? seed >>> 0 : hashString(seed)) || 1;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (n) => (n <= 0 ? 0 : Math.floor(next() * n));
  const pick = (items) => (Array.isArray(items) && items.length ? items[int(items.length)] : undefined);
  const shuffle = (items) => {
    const copy = Array.isArray(items) ? [...items] : [];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = int(i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };
  return { next, int, pick, shuffle };
}
