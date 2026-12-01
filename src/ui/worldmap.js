// The destination map, drawn in code.
//
// It is deliberately a schematic, not a survey map: land is a coarse plotted
// grid built from a short list of latitude and longitude boxes, so it locates
// a destination without pretending to geographic accuracy. No tiles, no
// network, no image file.

// Land as [lonMin, lonMax, latMin, latMax] boxes. Coarse on purpose.
const LAND = [
  // North America
  [-168, -141, 55, 71], [-141, -120, 50, 69], [-120, -95, 50, 67], [-95, -56, 45, 62],
  [-125, -95, 66, 74], [-95, -78, 66, 78], [-125, -100, 32, 49], [-100, -72, 30, 49],
  [-88, -79, 25, 32], [-80, -64, 62, 73],
  [-115, -97, 22, 32], [-105, -88, 15, 22], [-92, -78, 8, 18], [-85, -75, 18, 23],
  // Greenland and Iceland
  [-52, -22, 60, 72], [-46, -20, 70, 83], [-25, -13, 63, 67],
  // South America
  [-80, -50, -5, 11], [-74, -35, -12, 0], [-50, -35, -22, -5], [-70, -45, -25, -10],
  [-72, -54, -38, -25], [-74, -64, -52, -38], [-80, -70, -20, -2],
  // Europe
  [-10, 3, 36, 44], [-5, 8, 43, 51], [-10, 2, 50, 59], [5, 25, 45, 55],
  [7, 18, 37, 46], [15, 28, 36, 47], [5, 25, 55, 70], [20, 32, 55, 70],
  [28, 60, 44, 68], [26, 48, 36, 44],
  // Asia
  [60, 100, 50, 73], [100, 140, 52, 74], [140, 170, 56, 70], [170, 180, 62, 70],
  [45, 85, 36, 52], [75, 122, 22, 45], [126, 132, 33, 43],
  [130, 146, 31, 46], [68, 90, 8, 32], [95, 110, 5, 23], [95, 120, -8, 6],
  [110, 140, -9, 2], [117, 126, 5, 19], [35, 60, 12, 32], [44, 63, 25, 40],
  [79, 82, 6, 10],
  // Africa
  [-17, 33, 20, 34], [-17, 20, 5, 20], [8, 32, -5, 12], [30, 43, -12, 15],
  [41, 51, 2, 12], [12, 35, -35, -5], [43, 50, -26, -12],
  // Oceania
  [113, 153, -39, -11], [144, 148, -43, -40], [172, 178, -41, -34],
  [166, 174, -47, -40], [132, 151, -11, -1],
];

const LON_MIN = -180;
const LON_MAX = 180;
const LAT_MIN = -56;
const LAT_MAX = 80;
const STEP = 4;

/** The map's drawing box in its own units, for the SVG viewBox. */
export const MAP_BOX = Object.freeze({
  width: (LON_MAX - LON_MIN) / STEP,
  height: (LAT_MAX - LAT_MIN) / STEP,
});

/**
 * Project a coordinate into the map's own units (one unit per grid cell).
 * @param {number} lat Latitude in degrees.
 * @param {number} lon Longitude in degrees.
 * @returns {{x: number, y: number}} Position inside {@link MAP_BOX}.
 * @example
 * project(21.03, 105.85); // { x: ~71.5, y: ~14.7 }
 */
export function project(lat, lon) {
  return {
    x: (lon - LON_MIN) / STEP,
    y: (LAT_MAX - lat) / STEP,
  };
}

function isLand(lon, lat) {
  for (const [a, b, c, d] of LAND) {
    if (lon >= a && lon <= b && lat >= c && lat <= d) return true;
  }
  return false;
}

let cachedPath = null;

/**
 * The land grid as a single SVG path of small squares. Computed once and
 * cached, since the shape never changes.
 * @returns {string} An SVG path `d` attribute.
 * @example
 * svg.querySelector(".land").setAttribute("d", landPath());
 */
export function landPath() {
  if (cachedPath) return cachedPath;
  const parts = [];
  const size = 0.62; // leaves a visible gap between cells, so it reads as a grid
  for (let lat = LAT_MAX; lat > LAT_MIN; lat -= STEP) {
    for (let lon = LON_MIN; lon < LON_MAX; lon += STEP) {
      if (!isLand(lon + STEP / 2, lat - STEP / 2)) continue;
      const { x, y } = project(lat, lon);
      const px = +(x + (1 - size) / 2).toFixed(2);
      const py = +(y + (1 - size) / 2).toFixed(2);
      parts.push(`M${px} ${py}h${size}v${size}h-${size}z`);
    }
  }
  cachedPath = parts.join("");
  return cachedPath;
}

/**
 * Build the whole map as SVG markup: the land grid, a graticule, and one pin
 * per destination.
 * @param {object[]} destinations Destinations to pin.
 * @param {{selected?: string|null, idPrefix?: string}} [options] The slug to
 *   mark as chosen, and a prefix for element ids when more than one map is on
 *   the page.
 * @returns {string} SVG markup, sized by its viewBox so CSS can scale it.
 * @example
 * panel.innerHTML = worldMapSvg(DESTINATIONS, { selected: "kyoto-jp" });
 */
export function worldMapSvg(destinations, options = {}) {
  const { selected = null } = options;
  const { width, height } = MAP_BOX;
  const graticule = [];
  for (let lon = -120; lon <= 120; lon += 60) {
    const { x } = project(0, lon);
    graticule.push(`M${x.toFixed(2)} 0V${height}`);
  }
  for (const lat of [60, 30, 0, -30]) {
    const { y } = project(lat, 0);
    graticule.push(`M0 ${y.toFixed(2)}H${width}`);
  }

  const pins = destinations.map((destination) => {
    const { x, y } = project(destination.lat, destination.lon);
    const on = destination.slug === selected;
    return `<g class="pin${on ? " on" : ""}" data-slug="${destination.slug}" transform="translate(${x.toFixed(2)} ${y.toFixed(2)})" tabindex="0" role="button" aria-label="${destination.name}, ${destination.country}">
      <circle class="pin-hit" r="2.2"/>
      <circle class="pin-ring" r="1.5"/>
      <circle class="pin-dot" r="0.55"/>
    </g>`;
  }).join("");

  const label = selected
    ? (() => {
      const destination = destinations.find((d) => d.slug === selected);
      if (!destination) return "";
      const { x, y } = project(destination.lat, destination.lon);
      const flip = x > width * 0.72;
      return `<text class="pin-label" x="${(x + (flip ? -3.4 : 3.4)).toFixed(2)}" y="${(y + 1).toFixed(2)}" text-anchor="${flip ? "end" : "start"}">${destination.name}</text>`;
    })()
    : "";

  return `<svg class="worldmap" viewBox="0 0 ${width} ${height}" role="img" aria-label="Sơ đồ vị trí các điểm đến">
    <path class="graticule" d="${graticule.join("")}"/>
    <path class="land" d="${landPath()}"/>
    ${pins}
    ${label}
  </svg>`;
}

/**
 * A small folded-panel map for one destination: its own region, cropped from
 * the same grid, with the single pin.
 * @param {object} destination A destination record.
 * @returns {string} SVG markup.
 * @example
 * aside.innerHTML = regionMapSvg(getDestination("lisbon-pt"));
 */
export function regionMapSvg(destination) {
  const { x, y } = project(destination.lat, destination.lon);
  const half = 11;
  const left = Math.max(0, Math.min(MAP_BOX.width - half * 2, x - half));
  const top = Math.max(0, Math.min(MAP_BOX.height - half * 1.3, y - half * 0.65));
  return `<svg class="regionmap" viewBox="${left.toFixed(2)} ${top.toFixed(2)} ${half * 2} ${half * 1.3}" role="img" aria-label="Vị trí ${destination.name} trên sơ đồ">
    <path class="land" d="${landPath()}"/>
    <g class="pin on" transform="translate(${x.toFixed(2)} ${y.toFixed(2)})">
      <circle class="pin-ring" r="1.7"/>
      <circle class="pin-dot" r="0.8"/>
    </g>
  </svg>`;
}
