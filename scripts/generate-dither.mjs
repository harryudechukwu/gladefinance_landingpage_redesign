// Generates the Bayer-dithered patterns (the same technique as
// dither.neato.fun):
//   - public/dither/cards.svg: the two-colour face of the bank card in the
//     Card & Expense illustration.
//   - public/dither/cta.svg: a pixel "sunrise" rising from the bottom of the
//     call-to-action card, in three greens over a transparent ground.
//   node scripts/generate-dither.mjs

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const BAYER = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
];
const threshold = (col, row) => (BAYER[row % 8][col % 8] + 0.5) / 64;

const clamp = (n) => Math.min(1, Math.max(0, n));

// Ordered-dithers `level` (0..1 per cell) across `tones` (tone 0 is the
// ground), returning one path per tone above the ground. Cells of a tone are
// merged into horizontal runs to keep the paths short.
function dither({ cols, rows, cell, tones, level }) {
  const steps = tones.length - 1;
  const paths = tones.slice(1).map(() => "");
  for (let row = 0; row < rows; row++) {
    let tone = 0;
    let start = 0;
    const flush = (end) => {
      if (tone > 0 && end > start) {
        const w = (end - start) * cell;
        paths[tone - 1] += `M${start * cell} ${row * cell}h${w}v${cell}h-${w}z`;
      }
    };
    for (let col = 0; col <= cols; col++) {
      let next = 0;
      if (col < cols) {
        const scaled = clamp(level(col, row)) * steps;
        const base = Math.floor(scaled);
        next = Math.min(
          steps,
          base + (scaled - base > threshold(col, row) ? 1 : 0),
        );
      }
      if (next !== tone || col === cols) {
        flush(col);
        tone = next;
        start = col;
      }
    }
  }
  return paths;
}

function write(name, { cols, rows, cell, tones, level }) {
  const width = cols * cell;
  const height = rows * cell;
  const paths = dither({ cols, rows, cell, tones, level });
  const ground = tones[0]
    ? `<rect width="${width}" height="${height}" fill="${tones[0]}"/>`
    : "";
  const fills = paths
    .map((d, i) => (d ? `<path fill="${tones[i + 1]}" d="${d}"/>` : ""))
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" shape-rendering="crispEdges">${ground}${fills}</svg>\n`;
  const outDir = resolve(root, "public/dither");
  mkdirSync(outDir, { recursive: true });
  const file = resolve(outDir, name);
  writeFileSync(file, svg);
  console.log(`wrote ${file} (${(svg.length / 1024).toFixed(0)} KB)`);
}

// Two close dark greens: a calm texture, and white text on the lighter tone
// still clears 7.5:1 contrast (WCAG AAA). Dark on the left, brightening
// towards the bottom right.
write("cards.svg", {
  cols: 56,
  rows: 35,
  cell: 10,
  tones: ["#072e19", "#146036"],
  level: (col, row) => -0.2 + 0.75 * (col / 55) + 0.55 * (row / 34),
});

// Drawn at its natural size (8px cells) and anchored to the bottom centre of
// the card, which crops it at narrower widths. Brightest at the bottom
// centre, fading out towards the top and the sides; the ground is left
// transparent so the card's own green shows through.
const CTA = { cols: 162, rows: 40 };
write("cta.svg", {
  ...CTA,
  cell: 8,
  tones: [null, "#0b2f1a", "#114428", "#1b6339"],
  level: (col, row) => {
    const across = Math.abs(col - (CTA.cols - 1) / 2) / ((CTA.cols - 1) / 2);
    const up = 1 - row / (CTA.rows - 1);
    return 1.05 - Math.hypot(across * 0.95, up * 1.1);
  },
});
