// Generates the flat world map behind the "Underserved Markets" section.
//   node scripts/generate-map.mjs
// Outputs public/map/world.svg: Miller projection, Antarctica dropped, the
// markets Gladefinance serves in a brighter fill. The viewBox wraps the land
// itself, so every edge is a coastline rather than a straight crop.
// Also writes src/components/landing/world-map.json, the map's bounds, which
// Markets.tsx uses to put the flag pins in the right spot.

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const MAP = {
  width: 1000,
  // Where east meets west: the Bering Strait, so the seam splits open sea
  // rather than Russia or Alaska. Each landmass sits wholly to one side.
  west: -169,
  south: -56.5, // drop the specks past Cape Horn (South Sandwich Islands)
  pad: 6, // room around the land, in viewBox units
};

// ISO 3166-1 numeric ids (world-atlas uses them as geometry ids).
const MARKETS = new Set([
  "840",
  "826",
  "276",
  "250",
  "566",
  "076",
  "710",
  "682",
  "356",
  "156",
  "702",
]);
const ANTARCTICA = "010";

const COLORS = {
  land: "#164a2e",
  market: "#1f7444",
  border: "#06200f", // matches the section background
};

const TOLERANCE = 0.3; // Douglas–Peucker, in (roughly) viewBox units
const MIN_RING_AREA = 0.6; // drop specks smaller than this (units²)

// ---------------------------------------------------------------- projection

// World units: 1° of longitude is U, y grows southwards. The land's bounding
// box is mapped onto the viewBox at the end.
const U = MAP.width / 360;
const DEG = 180 / Math.PI;
const millerY = (lat) =>
  1.25 * Math.log(Math.tan(Math.PI / 4 + (0.4 * lat) / DEG));
const project = ([lon, lat]) => [
  lon * U,
  -millerY(Math.max(-85, Math.min(85, lat))) * DEG * U,
];
const SOUTH_Y = project([0, MAP.south])[1];
const TURN = 360 * U; // once round the world

// ---------------------------------------------------------------- topojson

const topo = JSON.parse(
  readFileSync(resolve(root, "scripts/data/countries-50m.json"), "utf8"),
);
const [sx, sy] = topo.transform.scale;
const [tx, ty] = topo.transform.translate;

function simplify(points) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a];
    const [bx, by] = points[b];
    const dx = bx - ax,
      dy = by - ay;
    const len = Math.hypot(dx, dy);
    let max = 0,
      index = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = points[i];
      // Closed arcs (whole islands) start and end on the same point.
      const d = len
        ? Math.abs(dy * (px - ax) - dx * (py - ay)) / len
        : Math.hypot(px - ax, py - ay);
      if (d > max) {
        max = d;
        index = i;
      }
    }
    if (max > TOLERANCE) {
      keep[index] = 1;
      stack.push([a, index], [index, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

// world-atlas outlines aren't cut at the antimeridian (d3 does that while
// rendering), so Russia, the Aleutians and Fiji jump from 180° to -180°.
// Arcs are unwrapped to run on continuously instead, and each ring is then
// moved a whole turn east or west to sit on its side of the seam.
// Arcs are shared between neighbours, so simplifying them (not rings) keeps
// borders watertight.
const arcs = topo.arcs.map((arc) => {
  let x = 0,
    y = 0,
    shift = 0,
    prev = null;
  const pts = arc.map(([dx, dy]) => {
    x += dx;
    y += dy;
    let lon = x * sx + tx + shift;
    if (prev !== null && Math.abs(lon - prev) > 180) {
      const wrap = lon > prev ? -360 : 360;
      shift += wrap;
      lon += wrap;
    }
    prev = lon;
    return project([lon, y * sy + ty]);
  });
  return simplify(pts);
});

const ring = (indexes) => {
  const pts = [];
  for (const i of indexes) {
    let a = i < 0 ? arcs[~i].slice().reverse() : arcs[i];
    if (pts.length) {
      // Line this arc up with where the ring has wandered to.
      const offset = Math.round((pts.at(-1)[0] - a[0][0]) / TURN) * TURN;
      if (offset) a = a.map(([x, y]) => [x + offset, y]);
      a = a.slice(1);
    }
    pts.push(...a);
  }
  return pts;
};

const toSide = (pts) => {
  const mean = pts.reduce((sum, [x]) => sum + x, 0) / pts.length;
  const turns = Math.floor((mean - MAP.west * U) / TURN);
  return turns ? pts.map(([x, y]) => [x - turns * TURN, y]) : pts;
};

const area = (pts) => {
  let s = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % pts.length];
    s += x0 * y1 - x1 * y0;
  }
  return Math.abs(s / 2);
};

// Rounded absolute points written as relative moves keep the file small
// without accumulating rounding drift.
const r1 = (n) => Math.round(n * 10) / 10;
const fmt = (n) => String(r1(n)).replace(/^(-?)0\./, "$1.");
// Numbers after the first "l" chain implicitly; only positives need a space.
const join = (n) => (n < 0 ? fmt(n) : ` ${fmt(n)}`);
function toPath(rings) {
  let d = "";
  for (const pts of rings) {
    let [px, py] = pts[0].map(r1);
    const start = `M${fmt(px)} ${fmt(py)}l`;
    let moves = "";
    for (const p of pts.slice(1)) {
      const [x, y] = p.map(r1);
      if (x === px && y === py) continue;
      const dx = r1(x - px),
        dy = r1(y - py);
      moves += (moves ? join(dx) : fmt(dx)) + join(dy);
      px = x;
      py = y;
    }
    if (moves) d += `${start}${moves}z`;
  }
  return d;
}

const land = [];
const markets = [];
for (const g of topo.objects.countries.geometries) {
  if (g.id === ANTARCTICA || !g.arcs) continue;
  const polygons = g.type === "Polygon" ? [g.arcs] : g.arcs;
  for (const polygon of polygons) {
    for (const indexes of polygon) {
      const pts = ring(indexes);
      if (pts.length < 3 || area(pts) < MIN_RING_AREA) continue;
      if (Math.min(...pts.map(([, y]) => y)) > SOUTH_Y) continue;
      // A ring that ends a turn from its start circles a pole.
      if (Math.abs(pts.at(-1)[0] - pts[0][0]) > TURN / 2)
        throw new Error(`${g.properties.name} wraps around a pole`);
      (MARKETS.has(g.id) ? markets : land).push(toSide(pts));
    }
  }
}

// Fit the viewBox to the land plus a little padding.
const all = [...land, ...markets].flat();
const xs = all.map(([x]) => x);
const ys = all.map(([, y]) => y);
const x0 = Math.min(...xs) - MAP.pad;
const y0 = Math.min(...ys) - MAP.pad;
const w = Math.max(...xs) + MAP.pad - x0;
const h = Math.max(...ys) + MAP.pad - y0;
const k = MAP.width / w;
const fit = (rings) =>
  rings.map((pts) => pts.map(([x, y]) => [(x - x0) * k, (y - y0) * k]));

const height = Math.round(h * k * 10) / 10;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MAP.width} ${height}" width="${MAP.width}" height="${height}">
<g stroke="${COLORS.border}" stroke-width=".5" stroke-linejoin="round" fill-rule="evenodd">
<path fill="${COLORS.land}" d="${toPath(fit(land))}"/>
<path fill="${COLORS.market}" d="${toPath(fit(markets))}"/>
</g>
</svg>
`;

// The left edge's longitude and the degrees across; the top edge's Miller y
// and the Miller units down; width / height; and a content hash for the URL,
// so browsers never pair a cached old map with new pin positions.
const bounds = {
  version: createHash("sha256").update(svg).digest("hex").slice(0, 10),
  west: x0 / U,
  lonSpan: w / U,
  top: -y0 / (DEG * U),
  millerSpan: h / (DEG * U),
  ratio: w / h,
};

mkdirSync(resolve(root, "public/map"), { recursive: true });
writeFileSync(resolve(root, "public/map/world.svg"), svg);
writeFileSync(
  resolve(root, "src/components/landing/world-map.json"),
  `${JSON.stringify(bounds, null, 2)}
`,
);
console.log(
  `world.svg  ${MAP.width}×${height}  ${(svg.length / 1024).toFixed(0)} KB  ` +
    `${land.length + markets.length} rings`,
  bounds,
);
