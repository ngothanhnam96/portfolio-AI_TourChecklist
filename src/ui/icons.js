// One line-icon set for the whole interface: 24px grid, 1.5 stroke, round
// caps, currentColor. Drawn as inline SVG so the tool stays zero-dependency
// and there is no image file anywhere in the repo.

const P = (d) => `<path d="${d}"/>`;
const C = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const R = (x, y, w, h, r = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;

const SHAPES = {
  search: C(11, 11, 7) + P("M20 20l-3.5-3.5"),
  pin: P("M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z") + C(12, 10, 3),
  map: P("M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"),
  calendar: R(3, 5, 18, 16, 2) + P("M3 10h18M8 3v4M16 3v4"),
  clock: C(12, 12, 9) + P("M12 7v5l3 2"),
  users: P("M16 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2") + C(9, 7, 4) + P("M17 4a4 4 0 0 1 0 7.75M22 20v-2a4 4 0 0 0-3-3.85"),
  flag: P("M5 21V4M5 4h11l-1.5 4L16 12H5"),
  compass: C(12, 12, 9) + P("M15.5 8.5l-2 5-5 2 2-5z"),
  wallet: P("M3 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2H4") + C(17, 13, 1.2),
  access: C(12, 4, 2) + P("M12 6v6h5M12 12l-3 9M17 12l2 5"),
  utensils: P("M6 3v8a2 2 0 0 0 4 0V3M8 11v10M17 3c-1.5 2-2 4-2 6 0 1.2.8 2 2 2V3zM17 11v10"),
  car: P("M5 17h14M4 17l1.5-6A2 2 0 0 1 7.4 9.5h9.2a2 2 0 0 1 1.9 1.5L20 17M4 17v2h3v-2M17 17v2h3v-2M3 13h18"),
  check: P("M20 6L9 17l-5-5"),
  chevron: P("M9 6l6 6-6 6"),
  down: P("M6 9l6 6 6-6"),
  printer: P("M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-2") + R(6, 14, 12, 7, 1),
  download: P("M12 3v12M7 11l5 5 5-5M4 20h16"),
  copy: R(9, 9, 11, 11, 2) + P("M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"),
  info: C(12, 12, 9) + P("M12 11v5M12 8h.01"),
  alert: P("M10.3 4.3 2.6 17.6A2 2 0 0 0 4.3 20.6h15.4a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"),
  plug: P("M9 2v6M15 2v6M7 8h10v3a5 5 0 0 1-10 0zM12 16v6"),
  droplet: P("M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"),
  shield: P("M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 11l2.5 2.5L16 9"),
  gift: R(3, 8, 18, 13, 2) + P("M3 13h18M12 8v13M12 8c-1 0-4 0-4-2.5S10.5 4 12 8zM12 8c1 0 4 0 4-2.5S13.5 4 12 8z"),
  plane: P("M3 13l18-7-5 16-3.5-6z"),
  ticket: P("M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 6v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-6zM10 7v10"),
  x: P("M18 6 6 18M6 6l12 12"),
  plus: P("M12 5v14M5 12h14"),
  trash: P("M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"),
  bookmark: P("M6 3h12v18l-6-4-6 4z"),
  back: P("M19 12H5M12 19l-7-7 7-7"),
  sun: C(12, 12, 4) + P("M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4"),
  rain: P("M6 15a4 4 0 0 1 .8-7.9 6 6 0 0 1 11.4 1.9A3.5 3.5 0 0 1 18 15zM8 18v2M12 18v3M16 18v2"),
  temp: P("M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0z") + C(12, 18, 1.2),
  language: P("M4 5h10M9 3v2c0 5-2.5 8-6 9M7 10c0 3 2.5 5.5 6 6.5M13 20l4-10 4 10M14.5 17h5"),
  hospital: R(3, 4, 18, 17, 2) + P("M12 9v7M8.5 12.5h7"),
  scale: P("M12 3v18M7 21h10M6 7h12M6 7 3 13h6zM18 7l-3 6h6z"),
  eye: P("M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z") + C(12, 12, 3),
  layers: P("M12 3 3 8l9 5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5"),
  tab: P("M4 20V6a2 2 0 0 1 2-2h7l3 3h2a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"),
  grid: R(3, 3, 7, 7, 1) + R(14, 3, 7, 7, 1) + R(3, 14, 7, 7, 1) + R(14, 14, 7, 7, 1),
  link: P("M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"),
  phone: P("M15 2h2a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h2M10 5h4M11 18h2"),
};

/**
 * Render one icon as an inline SVG string.
 * @param {string} name A key of the icon set; an unknown name gives a dot so
 *   a typo never leaves an empty box in the layout.
 * @param {number} [size] Pixel size, 16 or 18 across this interface.
 * @returns {string} SVG markup.
 * @example
 * element.innerHTML = icon("pin", 16);
 */
export function icon(name, size = 16) {
  const shape = SHAPES[name] ?? C(12, 12, 3);
  return `<svg class="i" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shape}</svg>`;
}

/** Every icon name in the set, for a quick visual check. @type {string[]} */
export const ICON_NAMES = Object.keys(SHAPES);
