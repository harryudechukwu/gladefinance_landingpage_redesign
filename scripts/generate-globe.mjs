// Generates the dotted "money movement" globe as static SVGs.
//   node scripts/generate-globe.mjs
// Outputs public/globe/globe-dark.svg and public/globe/globe-light.svg.
// Element ids/classes are stable so the landing page can animate them later.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const CONFIG = {
  size: 800,
  radius: 330,
  view: { lon: -30, lat: 16 }, // point of the earth facing the viewer
  dotSpacing: 5.2, // px between dots at the centre of the globe
  dotRadius: 1,
  seed: 11,
};

// [lon, lat]. progress = how far along the arc the money packet is (0..1).
const ROUTES = [
  { id: "newyork-lagos", from: [-74.0, 40.7], to: [3.4, 6.5], progress: 0.56 },
  { id: "saopaulo-london", from: [-46.6, -23.5], to: [-0.1, 51.5], progress: 0.4 },
  { id: "mexicocity-madrid", from: [-99.1, 19.4], to: [-3.7, 40.4], progress: 0.72 },
  { id: "bogota-miami", from: [-74.1, 4.7], to: [-80.2, 25.8], progress: 0.5 },
  { id: "lagos-johannesburg", from: [3.4, 6.5], to: [28.0, -26.2], progress: 0.55 },
];

const GLOBE = "#00c94f";

const THEMES = {
  dark: {
    background: "#000000",
    sphere: ["#08140d", "#010302"],
    rim: { color: GLOBE, opacity: 0.35 },
    atmosphere: { color: GLOBE, opacity: 0.22 },
    dots: GLOBE,
    arc: { color: GLOBE, opacity: 0.35 },
    trail: [GLOBE, "#d4f7e1"],
    packet: { core: "#ffffff", glow: GLOBE },
    node: { fill: "#000000", stroke: GLOBE, core: GLOBE, halo: GLOBE },
  },
  light: {
    background: null,
    sphere: ["#ffffff", "#effbf3"],
    rim: { color: GLOBE, opacity: 0.4 },
    atmosphere: { color: GLOBE, opacity: 0.1 },
    dots: GLOBE,
    arc: { color: GLOBE, opacity: 0.4 },
    trail: [GLOBE, "#00a843"],
    packet: { core: "#00a843", glow: GLOBE },
    node: { fill: "#ffffff", stroke: GLOBE, core: GLOBE, halo: GLOBE },
  },
};

// ---------------------------------------------------------------- land mask

function loadLandRings(path) {
  const topo = JSON.parse(readFileSync(path, "utf8"));
  const [sx, sy] = topo.transform.scale;
  const [tx, ty] = topo.transform.translate;
  const arcs = topo.arcs.map((arc) => {
    let x = 0, y = 0;
    return arc.map(([dx, dy]) => {
      x += dx;
      y += dy;
      return [x * sx + tx, y * sy + ty];
    });
  });
  const ring = (indexes) => {
    const pts = [];
    for (const i of indexes) {
      const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i];
      pts.push(...(pts.length ? a.slice(1) : a));
    }
    return pts;
  };
  const rings = [];
  for (const g of topo.objects.land.geometries) {
    const polygons = g.type === "Polygon" ? [g.arcs] : g.arcs;
    for (const polygon of polygons) for (const r of polygon) rings.push(ring(r));
  }
  return rings;
}

// Scanline-rasterise the land polygons into an equirectangular bitmap.
function buildLandMask(rings, res = 0.2) {
  const W = Math.round(360 / res), H = Math.round(180 / res);
  const mask = new Uint8Array(W * H);
  const crossings = Array.from({ length: H }, () => []);
  for (const r of rings) {
    for (let i = 0; i < r.length - 1; i++) {
      const [x0, y0] = r[i], [x1, y1] = r[i + 1];
      if (y0 === y1) continue;
      const lo = Math.min(y0, y1), hi = Math.max(y0, y1);
      const first = Math.max(0, Math.ceil((90 - hi) / res - 0.5));
      const last = Math.min(H - 1, Math.floor((90 - lo) / res - 0.5));
      for (let row = first; row <= last; row++) {
        const lat = 90 - (row + 0.5) * res;
        if (lat < lo || lat >= hi) continue;
        crossings[row].push(x0 + ((lat - y0) / (y1 - y0)) * (x1 - x0));
      }
    }
  }
  for (let row = 0; row < H; row++) {
    const xs = crossings[row].sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const c0 = Math.max(0, Math.ceil((xs[k] + 180) / res - 0.5));
      const c1 = Math.min(W - 1, Math.floor((xs[k + 1] + 180) / res - 0.5));
      mask.fill(1, row * W + c0, row * W + c1 + 1);
    }
  }
  return (lon, lat) => {
    const col = Math.min(W - 1, Math.max(0, Math.floor((lon + 180) / res)));
    const row = Math.min(H - 1, Math.max(0, Math.floor((90 - lat) / res)));
    return mask[row * W + col] === 1;
  };
}

// ---------------------------------------------------------------- geometry

const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Orthographic projection: returns screen x/y plus depth z (z > 0 faces the viewer).
function makeProjection({ size, radius, view }) {
  const c = size / 2;
  const l0 = rad(view.lon), p0 = rad(view.lat);
  const sinP0 = Math.sin(p0), cosP0 = Math.cos(p0);
  return (lon, lat, altitude = 1) => {
    const l = rad(lon) - l0, p = rad(lat);
    const cosP = Math.cos(p);
    const x = cosP * Math.sin(l);
    const y = cosP0 * Math.sin(p) - sinP0 * cosP * Math.cos(l);
    const z = sinP0 * Math.sin(p) + cosP0 * cosP * Math.cos(l);
    return { x: c + radius * altitude * x, y: c - radius * altitude * y, z, planar: Math.hypot(x, y) * altitude };
  };
}

const toVec = ([lon, lat]) => {
  const l = rad(lon), p = rad(lat);
  return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
};
const toLonLat = ([x, y, z]) => [deg(Math.atan2(y, x)), deg(Math.asin(Math.max(-1, Math.min(1, z))))];

// Great-circle arc lifted off the surface, projected to screen space.
function routePoints(project, from, to, steps = 72) {
  const a = toVec(from), b = toVec(to);
  const omega = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  const lift = 0.04 + 0.16 * omega;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const s0 = Math.sin((1 - t) * omega) / Math.sin(omega), s1 = Math.sin(t * omega) / Math.sin(omega);
    const v = [s0 * a[0] + s1 * b[0], s0 * a[1] + s1 * b[1], s0 * a[2] + s1 * b[2]];
    const [lon, lat] = toLonLat(v);
    const p = project(lon, lat, 1 + lift * Math.sin(Math.PI * t));
    if (p.z < 0 && p.planar < 1) console.warn(`route point hidden behind globe (${from} -> ${to}, t=${t.toFixed(2)})`);
    pts.push(p);
  }
  return pts;
}

// Point at a fraction of the projected arc length, plus the sub-polyline up to it.
function alongPolyline(pts, fraction) {
  const seg = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += seg[i - 1] = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  let target = total * fraction;
  for (let i = 0; i < seg.length; i++) {
    if (target <= seg[i]) {
      const k = seg[i] ? target / seg[i] : 0;
      return { x: pts[i].x + (pts[i + 1].x - pts[i].x) * k, y: pts[i].y + (pts[i + 1].y - pts[i].y) * k, index: i + 1 };
    }
    target -= seg[i];
  }
  const end = pts[pts.length - 1];
  return { x: end.x, y: end.y, index: pts.length - 1 };
}

// ---------------------------------------------------------------- svg

const n = (v) => (Math.round(v * 10) / 10).toString();
const pathD = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${n(p.x)} ${n(p.y)}`).join("");

// Jittered Fibonacci points over the whole sphere, kept where they fall on land.
function sampleLandDots(isLand) {
  const { radius, dotSpacing, seed } = CONFIG;
  const rand = mulberry32(seed);
  const count = Math.round((4 * Math.PI * radius * radius) / (dotSpacing * dotSpacing));
  const golden = Math.PI * (3 - Math.sqrt(5));
  const step = dotSpacing / radius; // angular spacing in radians
  const dots = [];
  for (let i = 0; i < count; i++) {
    let lat = deg(Math.asin(1 - (2 * (i + 0.5)) / count));
    let lon = deg(((i * golden) % (2 * Math.PI)) - Math.PI);
    lat += deg((rand() - 0.5) * 0.5 * step);
    lon += deg(((rand() - 0.5) * 0.5 * step) / Math.max(0.2, Math.cos(rad(lat))));
    if (isLand(lon, lat)) dots.push([lon, lat]);
  }
  return dots;
}

function buildDots(project, landDots) {
  const bands = [
    { min: 0.0, opacity: 0.2, r: 0.75 },
    { min: 0.15, opacity: 0.4, r: 0.85 },
    { min: 0.35, opacity: 0.65, r: 0.95 },
    { min: 0.6, opacity: 0.85, r: 1 },
    { min: 0.8, opacity: 1, r: 1 },
  ].map((b) => ({ ...b, dots: [] }));

  for (const [lon, lat] of landDots) {
    const p = project(lon, lat);
    if (p.z <= 0.02) continue;
    const band = bands.findLast((b) => p.z >= b.min);
    band.dots.push(p);
  }

  const r = CONFIG.dotRadius;
  return bands
    .filter((b) => b.dots.length)
    .map(
      (b) =>
        `    <g class="dot-band" data-depth="${b.min}" opacity="${b.opacity}">\n` +
        b.dots.map((p) => `      <circle cx="${n(p.x)}" cy="${n(p.y)}" r="${n(r * b.r * (0.85 + 0.3 * ((p.x * 7 + p.y * 13) % 1)))}"/>`).join("\n") +
        `\n    </g>`
    )
    .join("\n");
}

function buildRoute(project, route, theme) {
  const pts = routePoints(project, route.from, route.to);
  const start = pts[0], end = pts[pts.length - 1];
  const head = alongPolyline(pts, route.progress);
  const tail = alongPolyline(pts, Math.max(0, route.progress - 0.3));
  const trailPts = [tail, ...pts.slice(tail.index, head.index), head];
  const gid = `trail-${route.id}`;
  const { node, packet } = theme;

  const nodeSvg = (p, cls, halo) =>
    `      <g class="${cls}" transform="translate(${n(p.x)} ${n(p.y)})">\n` +
    (halo ? `        <circle class="node-halo" r="11" fill="${node.halo}" opacity="0.18"/>\n` : "") +
    `        <circle r="5" fill="${node.fill}" stroke="${node.stroke}" stroke-width="1.8"/>\n` +
    `        <circle r="2" fill="${node.core}"/>\n` +
    `      </g>`;

  return (
    `    <g class="route" id="route-${route.id}">\n` +
    `      <linearGradient id="${gid}" gradientUnits="userSpaceOnUse" x1="${n(tail.x)}" y1="${n(tail.y)}" x2="${n(head.x)}" y2="${n(head.y)}">\n` +
    `        <stop offset="0" stop-color="${theme.trail[0]}" stop-opacity="0"/>\n` +
    `        <stop offset="1" stop-color="${theme.trail[1]}"/>\n` +
    `      </linearGradient>\n` +
    `      <path class="route-arc" d="${pathD(pts)}" pathLength="1" fill="none" stroke="${theme.arc.color}" stroke-opacity="${theme.arc.opacity}" stroke-width="1.3" stroke-linecap="round"/>\n` +
    `      <path class="route-trail" d="${pathD(trailPts)}" fill="none" stroke="url(#${gid})" stroke-width="2.2" stroke-linecap="round"/>\n` +
    nodeSvg(start, "route-origin", false) +
    "\n" +
    nodeSvg(end, "route-destination", true) +
    "\n" +
    `      <g class="route-packet" transform="translate(${n(head.x)} ${n(head.y)})">\n` +
    `        <circle r="7" fill="${packet.glow}" opacity="0.25" filter="url(#glow)"/>\n` +
    `        <circle r="3" fill="${packet.core}"/>\n` +
    `      </g>\n` +
    `    </g>`
  );
}

function buildSvg(themeName, landDots) {
  const theme = THEMES[themeName];
  const { size, radius } = CONFIG;
  const c = size / 2;
  const project = makeProjection(CONFIG);
  const atmosphereR = radius + 46;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">
  <defs>
    <radialGradient id="sphere-fill" cx="0.38" cy="0.32" r="0.75">
      <stop offset="0" stop-color="${theme.sphere[0]}"/>
      <stop offset="1" stop-color="${theme.sphere[1]}"/>
    </radialGradient>
    <radialGradient id="atmosphere" cx="${c}" cy="${c}" r="${atmosphereR}" gradientUnits="userSpaceOnUse">
      <stop offset="${n((radius - 2) / atmosphereR * 100) / 100}" stop-color="${theme.atmosphere.color}" stop-opacity="${theme.atmosphere.opacity}"/>
      <stop offset="1" stop-color="${theme.atmosphere.color}" stop-opacity="0"/>
    </radialGradient>
    <filter id="glow" x="-100%" y="-100%" width="300%" height="300%">
      <feGaussianBlur stdDeviation="3"/>
    </filter>
  </defs>
${theme.background ? `  <rect id="background" width="${size}" height="${size}" fill="${theme.background}"/>\n` : ""}  <circle id="atmosphere-glow" cx="${c}" cy="${c}" r="${atmosphereR}" fill="url(#atmosphere)"/>
  <circle id="sphere" cx="${c}" cy="${c}" r="${radius}" fill="url(#sphere-fill)" stroke="${theme.rim.color}" stroke-opacity="${theme.rim.opacity}" stroke-width="1"/>
  <g id="dots" fill="${theme.dots}">
${buildDots(project, landDots)}
  </g>
  <g id="routes">
${ROUTES.map((r) => buildRoute(project, r, theme)).join("\n")}
  </g>
</svg>
`;
}

const landDots = sampleLandDots(buildLandMask(loadLandRings(resolve(root, "scripts/data/land-50m.json"))));
const outDir = resolve(root, "public/globe");
mkdirSync(outDir, { recursive: true });
for (const name of Object.keys(THEMES)) {
  const file = resolve(outDir, `globe-${name}.svg`);
  const svg = buildSvg(name, landDots);
  writeFileSync(file, svg);
  console.log(`wrote ${file} (${(svg.length / 1024).toFixed(0)} KB)`);
}

// Same dots for the interactive globe: little-endian Int16 [lon, lat] pairs in
// hundredths of a degree.
const packed = new Int16Array(landDots.length * 2);
landDots.forEach(([lon, lat], i) => {
  packed[i * 2] = Math.round(lon * 100);
  packed[i * 2 + 1] = Math.round(lat * 100);
});
const binFile = resolve(outDir, "land-dots.bin");
writeFileSync(binFile, packed);
console.log(`wrote ${binFile} (${landDots.length} dots, ${(packed.byteLength / 1024).toFixed(0)} KB)`);
