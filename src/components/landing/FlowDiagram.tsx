// "Move money" illustration, reworked from the GIF on gladefinance.co and
// stood upright: Gladefinance → partner bank → five currencies. Thin grey
// lines link them, curving apart rather than meeting at T-joints. The
// Gladefinance mark and the bank sit in round tiles the lines flow out of;
// each currency is a light green chip with its symbol and code side by side.
//
// A payment runs on a loop: one dot travels from the logo into the bank,
// leaves it, splits five ways at the fork and runs to every currency, and
// each pill flips to show the amount as its dot lands. Dots and flips share
// one SMIL timeline so they stay in step.
//
// Phones get their own narrower layout, with smaller chips.

const GREEN = "#00ab43";
const LINE = { color: "#dfe3df", width: 2 };

const CURRENCIES = [
  { symbol: "¥", code: "CNY", amount: "+¥180k" },
  { symbol: "€", code: "EUR", amount: "+€14.8k" },
  { symbol: "£", code: "GBP", amount: "+£9.2k" },
  { symbol: "₦", code: "NGN", amount: "+₦38.5m" },
  { symbol: "$", code: "USD", amount: "+$25k" },
];

// Currency chips: a subtle green wash and border, as on the feature cards,
// with the symbol and code in a deeper green that holds up on the wash.
const CHIP = { fill: "#f1fbf5", border: "#cdeedb", text: "#009539" };

// Timeline, in seconds. Dots move at one constant speed, so on the shared
// stem the five outgoing dots travel as one until the fork splits them.
const SPEED = 110; // viewBox units per second
const IN_START = 0.3;
const PAUSE = 0.35; // inside the bank before paying out
const FLIP = { slide: 0.3, hold: 2 }; // a pill's amount slides in, holds, out
const REST = 1; // after the last pill flips back, before the next payment

type LayoutConfig = {
  width: number;
  height: number;
  // Round tiles holding the mark and the bank, outlined like the lines.
  // Where a line meets a tile, the circle peels away `angle` degrees either
  // side of it and tapers into the line like a funnel, the two sides closing
  // in gradually until they run on as the single line, `drop` beyond the
  // circle.
  tile: { r: number; angle: number; drop: number };
  // Gladefinance mark (40×28 at scale 1) and bank building (42 square at
  // scale 1), each centred in its tile. The bank sits `gap` of straight line
  // below the logo's tile, and the fork the same `gap` below the bank's, so
  // the runs above and below the bank match.
  mark: { cy: number; scale: number };
  bank: { scale: number };
  gap: number;
  corner: number;
  dot: number;
  // Chip size, its text's class name, and that font size in viewBox units
  // (to place the baseline).
  chip: { w: number; h: number; text: string; size: number };
  // Chip centres, in CURRENCIES order, along one row.
  positions: { x: number; y: number }[];
};

const DESKTOP: LayoutConfig = {
  width: 600,
  height: 548,
  tile: { r: 36, angle: 40, drop: 26 },
  mark: { cy: 38, scale: 0.95 },
  bank: { scale: 0.72 },
  gap: 80,
  corner: 26,
  dot: 3,
  chip: { w: 80, h: 36, text: "text-[14px]", size: 14 },
  positions: [60, 180, 300, 420, 540].map((x) => ({ x, y: 526 })),
};

const MOBILE: LayoutConfig = {
  width: 340,
  height: 405,
  tile: { r: 30, angle: 40, drop: 22 },
  mark: { cy: 32, scale: 0.8 },
  bank: { scale: 0.64 },
  gap: 46,
  corner: 22,
  dot: 2.5,
  chip: { w: 58, h: 26, text: "text-[10.5px]", size: 10.5 },
  positions: [32, 101, 170, 239, 308].map((x) => ({ x, y: 387 })),
};

// Lines run a few units under the chips so their ends never show; dots stop
// on the chips' edges.
const TUCK = 3;

// Length of a quarter turn drawn as a quadratic curve of the given radius.
const turnLength = (radius: number) => {
  let length = 0;
  let px = 0;
  let py = 0;
  for (let i = 1; i <= 32; i++) {
    const t = i / 32;
    const x = t * t * radius;
    const y = 2 * (1 - t) * t * radius + t * t * radius;
    length += Math.hypot(x - px, y - py);
    px = x;
    py = y;
  }
  return length;
};

const buildLayout = (config: LayoutConfig) => {
  const { tile, mark, corner, gap } = config;
  const cx = config.width / 2;
  const chipHalf = config.chip.h / 2;
  const { r, drop } = tile;
  const angle = (tile.angle * Math.PI) / 180;
  // Where the circle peels away, relative to its centre, and the direction
  // it is heading there (as cos / sin of the angle).
  const peel = { x: r * Math.sin(angle), y: r * Math.cos(angle) };
  const heading = { x: Math.cos(angle), y: Math.sin(angle) };
  // Bézier handles: along the circle's tangent where a taper leaves it, and
  // along the line where it arrives. The long line handle makes the two
  // sides run beside the line for a while, so they merge rather than meet.
  const lead = r * 0.4;
  const merge = drop * 0.75;
  const n = (v: number) => Math.round(v * 100) / 100;
  const pt = (x: number, y: number) => `${n(x)} ${n(y)}`;

  // One closed outline, drawn clockwise. Between tapers it follows the
  // circle; a taper leaves the circle on its tangent (so there is no kink),
  // bends, and runs along the line to its tip, then mirrors back.
  const tilePath = (cy: number, lines: { top?: boolean; bottom?: boolean }) => {
    const arc = (x: number, y: number, large: 0 | 1) =>
      `A${r} ${r} 0 ${large} 1 ${pt(x, y)}`;
    const bottomTip = cy + r + drop;
    const topTip = cy - r - drop;
    const br = { x: cx + peel.x, y: cy + peel.y };
    const bl = { x: cx - peel.x, y: cy + peel.y };
    const tl = { x: cx - peel.x, y: cy - peel.y };
    const tr = { x: cx + peel.x, y: cy - peel.y };
    const bottom =
      `C${pt(br.x - lead * heading.x, br.y + lead * heading.y)} ${pt(cx, bottomTip - merge)} ${pt(cx, bottomTip)}` +
      `C${pt(cx, bottomTip - merge)} ${pt(bl.x + lead * heading.x, bl.y + lead * heading.y)} ${pt(bl.x, bl.y)}`;
    const top =
      `C${pt(tl.x + lead * heading.x, tl.y - lead * heading.y)} ${pt(cx, topTip + merge)} ${pt(cx, topTip)}` +
      `C${pt(cx, topTip + merge)} ${pt(tr.x - lead * heading.x, tr.y - lead * heading.y)} ${pt(tr.x, tr.y)}`;
    return lines.top
      ? `M${pt(tr.x, tr.y)}${arc(br.x, br.y, 0)}${bottom}${arc(tl.x, tl.y, 0)}${top}Z`
      : `M${pt(bl.x, bl.y)}${arc(br.x, br.y, 1)}${bottom}Z`;
  };
  const markTip = mark.cy + r + drop;
  const bankCy = markTip + gap + drop + r;
  const bankTopTip = bankCy - r - drop;
  const start = bankCy + r + drop;
  const fork = start + gap;
  const busY = fork + corner;
  const turn = turnLength(corner);

  const inEnd = IN_START + gap / SPEED;
  const outStart = inEnd + PAUSE;

  // A stem drops from the bank to a visible fork: the middle line runs
  // straight on, the rest curve away either side, run along a shared line,
  // then curve down to their chips. They never meet at a T; where one leaves
  // another it peels away on a rounded turn, so the lines interlock.
  const currencies = CURRENCIES.map((currency, i) => {
    const { x, y } = config.positions[i];
    const top = y - chipHalf;
    let route: (endY: number) => string;
    let length: number;
    if (x === cx) {
      route = (endY) => `M${cx} ${start}V${endY}`;
      length = top - start;
    } else {
      const dir = x < cx ? -1 : 1;
      route = (endY) =>
        `M${cx} ${start}V${fork}Q${cx} ${busY} ${cx + dir * corner} ${busY}H${x - dir * corner}Q${x} ${busY} ${x} ${busY + corner}V${endY}`;
      length =
        gap +
        turn +
        (Math.abs(x - cx) - 2 * corner) +
        turn +
        (top - busY - corner);
    }
    return {
      ...currency,
      x,
      y,
      line: route(top + TUCK),
      route: route(top),
      arrive: outStart + length / SPEED,
    };
  });
  const lastArrival = Math.max(...currencies.map((c) => c.arrive));

  return {
    ...config,
    cx,
    bankCy,
    inEnd,
    outStart,
    cycle: lastArrival + 2 * FLIP.slide + FLIP.hold + REST,
    payIn: `M${cx} ${markTip}V${bankTopTip}`,
    tiles: [
      tilePath(mark.cy, { bottom: true }),
      tilePath(bankCy, { top: true, bottom: true }),
    ],
    currencies,
  };
};

type Layout = ReturnType<typeof buildLayout>;

// Gladefinance mark (arrow into the "G"), drawn in a 40×28 box.
const GladeMark = ({ transform }: { transform: string }) => (
  <g transform={transform}>
    <g fill="none" stroke="#0a0a0a" strokeWidth={3.2}>
      <path d="M36.43 6.93A11 11 0 0 0 18.47 8.5" />
      <path d="M18.47 19.5A11 11 0 0 0 38.83 15.91V13.5H28.5" />
    </g>
    <g fill={GREEN}>
      <path d="M14.6 9.4 24 14.8 15 20.4z" />
      <rect x={0} y={11.6} width={4.2} height={2.6} />
      <rect x={7.2} y={11.6} width={9} height={2.6} />
      <rect x={3.6} y={15.6} width={6} height={2.6} />
      <rect x={11.6} y={15.6} width={5} height={2.6} />
    </g>
  </g>
);

// Line-art bank building with a green door, centred on (0, 0). Kept custom
// on purpose: preferred over the Remix building icon.
const Building = ({ transform }: { transform: string }) => (
  <g
    transform={transform}
    fill="none"
    stroke="#1f1f1f"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M-20 22H22" />
    <path d="M-16 22V-20H6V22" />
    <path d="M6 -6H16V22" />
    <path d="M-10 -12H-6M0 -12H-2M-10 -3H-6M0 -3H-2M-10 6H-6M0 6H-2" />
    <path d="M10 2H12M10 10H12" />
    <path d="M-9 22V14H-1V22" stroke={GREEN} />
  </g>
);

const EASE = "0.4 0 0.2 1";

const Diagram = ({
  layout,
  className,
}: {
  layout: Layout;
  className: string;
}) => {
  const { cx, mark, bank, chip, currencies, cycle } = layout;
  const clipId = `pill-clip-${layout.width}`;
  const dur = `${cycle}s`;
  const k = (t: number) => (t / cycle).toFixed(4);

  // A dot gliding along `d` between `start` and `end`, fading in as it sets
  // off and out once it lands.
  const dot = (d: string, start: number, end: number) => (
    <circle
      key={d}
      r={layout.dot}
      fill={GREEN}
      opacity={0}
      className="motion-reduce:hidden"
    >
      <animateMotion
        path={d}
        keyPoints="0;0;1;1"
        keyTimes={`0;${k(start)};${k(end)};1`}
        calcMode="linear"
        dur={dur}
        repeatCount="indefinite"
      />
      <animate
        attributeName="opacity"
        values="0;0;1;1;0;0"
        keyTimes={`0;${k(start)};${k(start + 0.12)};${k(end)};${k(end + 0.15)};1`}
        dur={dur}
        repeatCount="indefinite"
      />
    </circle>
  );

  // As its dot lands, a pill's label slides up and out while the amount
  // slides up in; it holds, then the label comes back.
  const flip = (
    at: number,
    shift: string,
    opacity: string,
    target: "label" | "amount",
  ) => {
    const times = [
      0,
      at,
      at + FLIP.slide,
      at + FLIP.slide + FLIP.hold,
      at + 2 * FLIP.slide + FLIP.hold,
      cycle,
    ];
    const keyTimes = times.map(k).join(";");
    const keySplines = Array(times.length - 1)
      .fill(EASE)
      .join(";");
    return (
      <>
        <animateTransform
          key={`${target}-shift`}
          attributeName="transform"
          type="translate"
          values={shift}
          keyTimes={keyTimes}
          calcMode="spline"
          keySplines={keySplines}
          dur={dur}
          repeatCount="indefinite"
        />
        <animate
          key={`${target}-fade`}
          attributeName="opacity"
          values={opacity}
          keyTimes={keyTimes}
          calcMode="spline"
          keySplines={keySplines}
          dur={dur}
          repeatCount="indefinite"
        />
      </>
    );
  };

  const h = chip.h;
  const textY = chip.h / 2 + chip.size * 0.35;
  const label = (c: (typeof currencies)[number]) => (
    <>
      <tspan>{c.symbol}</tspan>
      <tspan dx={chip.size * 0.35}>{c.code}</tspan>
    </>
  );

  return (
    <svg
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      role="img"
      aria-label="Payments flowing from Gladefinance through a partner bank into yuan, euro, pound, naira and dollar"
      className={`overflow-visible ${className}`}
    >
      <defs>
        <clipPath id={clipId}>
          <rect width={chip.w} height={chip.h} rx={chip.h / 2} />
        </clipPath>
      </defs>

      {/* Branches share their paths up to where they curve apart. */}
      <g
        fill="none"
        stroke={LINE.color}
        strokeWidth={LINE.width}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={layout.payIn} />
        {currencies.map((c) => (
          <path key={c.code} d={c.line} />
        ))}
      </g>

      {layout.tiles.map((d) => (
        <path
          key={d}
          d={d}
          fill="#ffffff"
          stroke={LINE.color}
          strokeWidth={LINE.width}
          strokeLinejoin="round"
        />
      ))}
      <GladeMark
        transform={`translate(${cx - 20 * mark.scale} ${mark.cy - 14 * mark.scale}) scale(${mark.scale})`}
      />
      {/* The building is drawn from -20 to 22 each way; nudge it to centre. */}
      <Building
        transform={`translate(${cx - bank.scale} ${layout.bankCy - bank.scale}) scale(${bank.scale})`}
      />

      {currencies.map((c) => (
        <g
          key={c.code}
          transform={`translate(${c.x - chip.w / 2} ${c.y - chip.h / 2})`}
        >
          <rect
            width={chip.w}
            height={chip.h}
            rx={chip.h / 2}
            fill={CHIP.fill}
            stroke={CHIP.border}
          />
          <g
            clipPath={`url(#${clipId})`}
            fill={CHIP.text}
            className={`font-inter font-semibold ${chip.text}`}
          >
            {/* With reduced motion the pill just shows its label. */}
            <text
              x={chip.w / 2}
              y={textY}
              textAnchor="middle"
              className="hidden motion-reduce:inline"
            >
              {label(c)}
            </text>
            <g className="motion-reduce:hidden">
              <text x={chip.w / 2} y={textY} textAnchor="middle">
                {label(c)}
                {flip(
                  c.arrive,
                  `0 0;0 0;0 ${-h};0 ${h};0 0;0 0`,
                  "1;1;0;0;1;1",
                  "label",
                )}
              </text>
              <text x={chip.w / 2} y={textY} textAnchor="middle" opacity={0}>
                {c.amount}
                {flip(
                  c.arrive,
                  `0 ${h};0 ${h};0 0;0 0;0 ${-h};0 ${-h}`,
                  "0;0;1;1;0;0",
                  "amount",
                )}
              </text>
            </g>
          </g>
        </g>
      ))}

      {/* The payment: one dot into the bank, five out of it. Drawn last so
          the dots ride over the lines and land on the chips' edges. */}
      {dot(layout.payIn, IN_START, layout.inEnd)}
      {currencies.map((c) => dot(c.route, layout.outStart, c.arrive))}
    </svg>
  );
};

const DESKTOP_LAYOUT = buildLayout(DESKTOP);
const MOBILE_LAYOUT = buildLayout(MOBILE);

export const FlowDiagram = () => (
  <div>
    <Diagram
      layout={MOBILE_LAYOUT}
      className="mx-auto h-auto w-full max-w-[400px] sm:hidden"
    />
    <Diagram
      layout={DESKTOP_LAYOUT}
      className="mx-auto hidden h-auto max-h-[calc(100dvh-18rem)] w-full max-w-[600px] sm:block"
    />
  </div>
);
