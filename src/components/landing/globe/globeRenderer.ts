// Canvas renderer for the dotted globes: land dots from
// public/globe/land-dots.bin (written by scripts/generate-globe.mjs), payment
// beams flying between trade hubs, and a slow sway around Africa. Optionally
// carries a payment tag along one beam at a time.

type LonLat = readonly [lon: number, lat: number];

const CITIES = {
  abuja: [7.4, 9.06],
  accra: [-0.19, 5.6],
  cairo: [31.24, 30.04],
  dubai: [55.27, 25.2],
  frankfurt: [8.68, 50.11],
  guangzhou: [113.26, 23.13],
  istanbul: [28.98, 41.01],
  lagos: [3.38, 6.52],
  lisbon: [-9.14, 38.72],
  london: [-0.13, 51.51],
  madrid: [-3.7, 40.42],
  mexicoCity: [-99.13, 19.43],
  miami: [-80.19, 25.76],
  mumbai: [72.88, 19.08],
  nairobi: [36.82, -1.29],
  newYork: [-74.0, 40.71],
  rotterdam: [4.48, 51.92],
  saoPaulo: [-46.63, -23.55],
  shanghai: [121.47, 31.23],
  singapore: [103.82, 1.35],
  toronto: [-79.38, 43.65],
} as const satisfies Record<string, LonLat>;

type City = keyof typeof CITIES;

const CORRIDORS: [City, City][] = [
  ["lagos", "london"],
  ["lagos", "guangzhou"],
  ["lagos", "dubai"],
  ["abuja", "frankfurt"],
  ["accra", "newYork"],
  ["nairobi", "dubai"],
  ["nairobi", "mumbai"],
  ["cairo", "istanbul"],
  ["istanbul", "lagos"],
  ["shanghai", "rotterdam"],
  ["guangzhou", "nairobi"],
  ["mumbai", "dubai"],
  ["dubai", "singapore"],
  ["newYork", "london"],
  ["toronto", "frankfurt"],
  ["mexicoCity", "madrid"],
  ["miami", "lagos"],
  ["saoPaulo", "lisbon"],
];

const GREEN = "0, 201, 79"; // #00c94f
const DEEP_GREEN = "0, 168, 67"; // #00a843

// "hero" frames the globe for the hero; "card" for a feature card.
export type GlobeVariant = "hero" | "card";

// Where the sphere sits in a canvas of the given size.
const FRAMING: Record<
  GlobeVariant,
  (w: number, h: number) => { cx: number; cy: number; radius: number }
> = {
  // Same framing as the static SVG: sphere spans 82.5% of the width.
  hero: (w) => ({ cx: w / 2, cy: w / 2, radius: w * 0.4125 }),
  // A big dome rising from the bottom of the card.
  card: (w, h) => ({ cx: w / 2, cy: h * 0.12 + w * 0.95, radius: w * 0.95 }),
};

// Tilted so the visible top of the dome shows the 0°–60°N trade band, and
// swaying gently either side of Africa rather than spinning all the way round.
const PITCH = (-22 * Math.PI) / 180;
const BASE_YAW = (12 * Math.PI) / 180;
const SWAY = (18 * Math.PI) / 180;
const SWAY_RATE = 0.00009; // phase per ms, ~70 s back and forth

// Flights take FLIGHT_MS plus a little more per radian travelled.
const FLIGHT_MS = 3400;
const FLIGHT_MS_PER_RAD = 1100;
const SPAWN_MS = 1300;
const MAX_ROUTES = 5;
const ARC_SAMPLES = 48;
const BEAM_SEGMENTS = 24;

// Dots fade towards the limb; drawn in a few alpha passes to batch state.
const ALPHA_BANDS = [0.35, 0.6, 0.85, 1];

const TAU = Math.PI * 2;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;

const toVec = ([lon, lat]: LonLat): [number, number, number] => {
  const l = (lon * Math.PI) / 180;
  const p = (lat * Math.PI) / 180;
  return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
};

// Great-circle arc lifted off the surface, as xyz triples.
const buildRoute = (from: LonLat, to: LonLat) => {
  const a = toVec(from);
  const b = toVec(to);
  const omega = Math.acos(
    Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])),
  );
  const lift = 0.03 + 0.12 * omega;
  const arc = new Float32Array((ARC_SAMPLES + 1) * 3);
  for (let i = 0; i <= ARC_SAMPLES; i++) {
    const t = i / ARC_SAMPLES;
    const s0 = Math.sin((1 - t) * omega) / Math.sin(omega);
    const s1 = Math.sin(t * omega) / Math.sin(omega);
    const h = 1 + lift * Math.sin(Math.PI * t);
    for (let k = 0; k < 3; k++) arc[i * 3 + k] = (s0 * a[k] + s1 * b[k]) * h;
  }
  return { arc, duration: FLIGHT_MS + omega * FLIGHT_MS_PER_RAD };
};

const ROUTES = CORRIDORS.map(([from, to]) =>
  buildRoute(CITIES[from], CITIES[to]),
);
type Route = (typeof ROUTES)[number];

const loadLandDots = async (signal: AbortSignal) => {
  const res = await fetch("/globe/land-dots.bin", { signal });
  const packed = new Int16Array(await res.arrayBuffer());
  const count = packed.length / 2;
  const dots = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  // Lehmer RNG so every visitor sees the same speckle.
  let state = 7;
  for (let i = 0; i < count; i++) {
    dots.set(toVec([packed[i * 2] / 100, packed[i * 2 + 1] / 100]), i * 3);
    state = (state * 16807) % 2147483647;
    seeds[i] = (state - 1) / 2147483646;
  }
  return { dots, seeds };
};

// A payment tag that rides the head of one beam at a time. `el` holds
// [data-amount] and [data-currency] children; each new ride shows the next
// payment.
export type GlobeLabel = {
  el: HTMLElement;
  payments: readonly (readonly [amount: string, currency: string])[];
};

export type GlobeOptions = {
  reducedMotion: boolean;
  variant?: GlobeVariant;
  label?: GlobeLabel;
};

/** Starts rendering into `canvas`; returns a cleanup function. */
export const createGlobe = (
  canvas: HTMLCanvasElement,
  { reducedMotion, variant = "hero", label }: GlobeOptions,
) => {
  const maybeCtx = canvas.getContext("2d");
  if (!maybeCtx) return () => {};
  const ctx = maybeCtx;

  let dots = new Float32Array(0);
  let seeds = new Float32Array(0);
  let projected = new Float32Array(0);
  const arcScratch = new Float32Array((ARC_SAMPLES + 1) * 3);

  let width = 0;
  let height = 0;
  let cx = 0;
  let cy = 0;
  let radius = 0;
  let sphereFill: CanvasGradient | null = null;

  let cosYaw = Math.cos(BASE_YAW);
  let sinYaw = Math.sin(BASE_YAW);
  const cosPitch = Math.cos(PITCH);
  const sinPitch = Math.sin(PITCH);

  let frame = 0;
  let lastSpawn = -Infinity;
  let inView = true;
  const active: { route: Route; start: number }[] = [];

  // The route the payment tag is riding, and which payment it shows next.
  let labelled: Route | null = null;
  let paymentIndex = 0;
  let labelWidth = 0;

  const setYaw = (now: number) => {
    const sway = reducedMotion ? 0 : SWAY * Math.sin(now * SWAY_RATE);
    const yaw = BASE_YAW + sway;
    cosYaw = Math.cos(yaw);
    sinYaw = Math.sin(yaw);
  };

  // Writes screen x, y and depth z (> 0 faces the viewer) into out[o..o+2].
  const project = (
    gx: number,
    gy: number,
    gz: number,
    out: Float32Array,
    o: number,
  ) => {
    const a = gx * cosYaw + gy * sinYaw;
    const b = gy * cosYaw - gx * sinYaw;
    out[o] = cx + radius * b;
    out[o + 1] = cy - radius * (cosPitch * gz - sinPitch * a);
    out[o + 2] = sinPitch * gz + cosPitch * a;
  };

  // Projects a route's arc; the third slot becomes a visibility flag. Arcs are
  // clipped at the horizon so routes rotating away don't loop past the limb.
  const projectArc = (route: Route) => {
    const { arc } = route;
    for (let i = 0; i <= ARC_SAMPLES; i++) {
      const o = i * 3;
      project(arc[o], arc[o + 1], arc[o + 2], arcScratch, o);
      arcScratch[o + 2] = arcScratch[o + 2] < 0 ? 0 : 1;
    }
    return arcScratch;
  };

  const pointOnArc = (p: Float32Array, f: number) => {
    const s = f * ARC_SAMPLES;
    const i = Math.min(ARC_SAMPLES - 1, Math.floor(s));
    const k = s - i;
    const o = i * 3;
    return {
      x: p[o] + (p[o + 3] - p[o]) * k,
      y: p[o + 1] + (p[o + 4] - p[o + 1]) * k,
      visible: p[o + 2] > 0 && p[o + 5] > 0,
    };
  };

  const traceArc = (p: Float32Array, f0: number, f1: number) => {
    ctx.beginPath();
    let pen = false;
    const visit = (f: number) => {
      const pt = pointOnArc(p, f);
      if (!pt.visible) {
        pen = false;
      } else if (pen) {
        ctx.lineTo(pt.x, pt.y);
      } else {
        ctx.moveTo(pt.x, pt.y);
        pen = true;
      }
    };
    visit(f0);
    for (let i = Math.floor(f0 * ARC_SAMPLES) + 1; i < f1 * ARC_SAMPLES; i++) {
      visit(i / ARC_SAMPLES);
    }
    visit(f1);
  };

  const drawNode = (p: Float32Array, f: number, alpha: number) => {
    const o = f === 0 ? 0 : ARC_SAMPLES * 3;
    if (!p[o + 2] || alpha <= 0) return;
    const x = p[o];
    const y = p[o + 1];
    ctx.globalAlpha = alpha;
    ctx.fillStyle = `rgba(${GREEN}, 0.18)`;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = `rgb(${GREEN})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = `rgb(${GREEN})`;
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  };

  // Hands the tag to `route` with the next payment's amount.
  const attachLabel = (route: Route) => {
    if (!label) return;
    labelled = route;
    const [amount, currency] =
      label.payments[paymentIndex++ % label.payments.length];
    const amountEl = label.el.querySelector("[data-amount]");
    const currencyEl = label.el.querySelector("[data-currency]");
    if (amountEl) amountEl.textContent = amount;
    if (currencyEl) currencyEl.textContent = currency;
    labelWidth = label.el.offsetWidth;
  };

  // Keeps the tag beside the beam's head while the payment is in flight,
  // fading out as it lands; it flips left near the right edge.
  const placeLabel = (
    tip: { x: number; y: number; visible: boolean },
    t: number,
  ) => {
    if (!label) return;
    const alpha = tip.visible
      ? clamp01(t / 0.08) * (1 - clamp01((t - 0.55) / 0.1))
      : 0;
    const x =
      tip.x + 14 + labelWidth < width - 8
        ? tip.x + 14
        : tip.x - 14 - labelWidth;
    const y = Math.max(8, tip.y - 44);
    label.el.style.opacity = alpha.toFixed(3);
    label.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
  };

  const drawRoute = (route: Route, t: number) => {
    const p = projectArc(route);
    const head = easeOut(clamp01(t / 0.62));
    const tail = easeInOut(clamp01((t - 0.3) / 0.7));
    const fade = clamp01(t / 0.08) * (1 - clamp01((t - 0.85) / 0.15));

    ctx.lineCap = "round";
    ctx.strokeStyle = `rgba(${GREEN}, ${0.18 * fade})`;
    ctx.lineWidth = 1.2;
    traceArc(p, 0, 1);
    ctx.stroke();

    // The beam brightens towards its head.
    ctx.lineWidth = 2;
    for (let s = 0; s < BEAM_SEGMENTS && head > tail; s++) {
      const f0 = tail + ((head - tail) * s) / BEAM_SEGMENTS;
      const f1 = tail + ((head - tail) * (s + 1)) / BEAM_SEGMENTS;
      const alpha = 0.15 + (0.8 * (s + 1)) / BEAM_SEGMENTS;
      ctx.strokeStyle = `rgba(${DEEP_GREEN}, ${alpha})`;
      traceArc(p, f0, f1);
      ctx.stroke();
    }

    const tip = pointOnArc(p, head);
    if (head < 1 && tip.visible) {
      ctx.fillStyle = `rgb(${DEEP_GREEN})`;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 2.6, 0, TAU);
      ctx.fill();
    }
    if (route === labelled) {
      placeLabel(tip, t);
      // Once it has faded on landing, free the tag for the next payment.
      if (t >= 0.66) labelled = null;
    }

    drawNode(p, 0, fade);
    if (head >= 0.98) drawNode(p, 1, fade);

    // Arrival ring.
    const pulse = (t - 0.62) / 0.3;
    const o = ARC_SAMPLES * 3;
    if (pulse > 0 && pulse < 1 && p[o + 2]) {
      ctx.strokeStyle = `rgba(${GREEN}, ${0.8 * (1 - pulse)})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p[o], p[o + 1], 3 + easeOut(pulse) * 14, 0, TAU);
      ctx.stroke();
    }
  };

  const draw = (now: number) => {
    setYaw(now);
    ctx.clearRect(0, 0, width, height);

    if (sphereFill) {
      ctx.fillStyle = sphereFill;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, TAU);
      ctx.fill();
    }

    // Square specks of varied size, smaller towards the limb.
    const count = seeds.length;
    for (let i = 0; i < count; i++) {
      project(dots[i * 3], dots[i * 3 + 1], dots[i * 3 + 2], projected, i * 3);
    }
    const unit = Math.min(1.5, Math.max(0.7, radius / 420));
    ctx.fillStyle = `rgb(${GREEN})`;
    for (let b = 0; b < ALPHA_BANDS.length; b++) {
      const lo = b / ALPHA_BANDS.length;
      const hi = (b + 1) / ALPHA_BANDS.length;
      ctx.globalAlpha = ALPHA_BANDS[b];
      for (let i = 0; i < count; i++) {
        const z = projected[i * 3 + 2];
        const y = projected[i * 3 + 1];
        if (z <= 0 || y > height + 4) continue;
        const limb = clamp01(z * 2.2 + 0.15);
        if (limb < lo || (limb >= hi && b < ALPHA_BANDS.length - 1)) continue;
        const size = (1.1 + seeds[i] * 1.1) * unit * (0.55 + 0.45 * limb);
        ctx.fillRect(projected[i * 3] - size / 2, y - size / 2, size, size);
      }
    }
    ctx.globalAlpha = 1;

    if (label && !labelled) label.el.style.opacity = "0";
    for (const { route, start } of active) {
      drawRoute(route, reducedMotion ? 0.5 : (now - start) / route.duration);
    }
  };

  // Only launch routes whose ends sit on the visible, unfaded part of the dome.
  const isOnShow = (route: Route) => {
    const p = projectArc(route);
    const end = ARC_SAMPLES * 3;
    return [0, end].every(
      (o) =>
        p[o + 2] > 0 &&
        p[o + 1] > 0 &&
        p[o + 1] < height * 0.75 &&
        p[o] > 0 &&
        p[o] < width,
    );
  };

  const spawn = (now: number) => {
    const idle = ROUTES.filter(
      (route) => !active.some((a) => a.route === route) && isOnShow(route),
    );
    if (!idle.length) return;
    const route = idle[Math.floor(Math.random() * idle.length)];
    active.push({ route, start: now });
    if (!labelled) attachLabel(route);
  };

  const updateRoutes = (now: number) => {
    if (reducedMotion) return;
    for (let i = active.length - 1; i >= 0; i--) {
      if (now - active[i].start > active[i].route.duration) {
        if (active[i].route === labelled) labelled = null;
        active.splice(i, 1);
      }
    }
    if (active.length < MAX_ROUTES && now - lastSpawn > SPAWN_MS) {
      setYaw(now);
      spawn(now);
      lastSpawn = now;
    }
  };

  const tick = (now: number) => {
    frame = 0;
    updateRoutes(now);
    draw(now);
    if (inView && !reducedMotion) frame = requestAnimationFrame(tick);
  };

  const wake = () => {
    if (!frame && inView) frame = requestAnimationFrame(tick);
  };

  const resize = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ({ cx, cy, radius } = FRAMING[variant](width, height));
    sphereFill = ctx.createRadialGradient(
      cx - radius * 0.24,
      cy - radius * 0.36,
      0,
      cx - radius * 0.24,
      cy - radius * 0.36,
      radius * 1.5,
    );
    sphereFill.addColorStop(0, "#ffffff");
    sphereFill.addColorStop(1, "#effbf3");
    draw(performance.now());
  };

  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);

  const viewObserver = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) wake();
    else if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  viewObserver.observe(canvas);

  const abort = new AbortController();
  loadLandDots(abort.signal)
    .then((loaded) => {
      dots = loaded.dots;
      seeds = loaded.seeds;
      projected = new Float32Array(loaded.dots.length);
      if (reducedMotion) {
        const now = performance.now();
        setYaw(now);
        for (const route of ROUTES.filter(isOnShow).slice(0, MAX_ROUTES)) {
          active.push({ route, start: now });
        }
        if (active[0]) attachLabel(active[0].route);
      }
      draw(performance.now());
      canvas.style.opacity = "1";
      wake();
    })
    .catch(() => {
      // Aborted on unmount, or the data failed to load: leave the globe empty.
    });

  return () => {
    abort.abort();
    if (frame) cancelAnimationFrame(frame);
    resizeObserver.disconnect();
    viewObserver.disconnect();
  };
};
