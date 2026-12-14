// Feature card illustrations in the spirit of Stripe's: a few fragments of
// real interface, each telling one story at a glance, with a short sequence
// that plays when the card scrolls into view and replays on hover (keyframes
// in globals.css, started by PlayOnView). Purely decorative: the card text carries the
// meaning, so these sit inside an aria-hidden wrapper.

import { RiCheckLine, RiSparkling2Fill, RiWifiLine } from "@remixicon/react";
import type { CSSProperties, ReactNode } from "react";
import { InteractiveGlobe } from "./globe/InteractiveGlobe";
import { LiveEarnings } from "./LiveEarnings";

const delay = (seconds: number): CSSProperties => ({
  animationDelay: `${seconds}s`,
});

// A fragment of interface: a single card, light or dark.
const Frag = ({
  children,
  dark = false,
  className = "",
  style,
}: {
  children: ReactNode;
  dark?: boolean;
  className?: string;
  style?: CSSProperties;
}) => (
  <div
    style={style}
    className={`rounded-[16px] border p-4 font-inter ${
      dark
        ? "border-white/10 bg-[#0c0f0d] text-white"
        : "border-[#d6efe0] bg-white text-ink"
    } ${className}`}
  >
    {children}
  </div>
);

const Pill = ({ children }: { children: ReactNode }) => (
  <span className="rounded-full border border-brand/25 bg-brand/10 px-2 py-0.5 text-[11px] font-medium whitespace-nowrap text-brand">
    {children}
  </span>
);

// Progress bar that fills to `fill`% with the brand gradient, then replays.
const Meter = ({ fill = 100, className = "" }) => (
  <div className={`h-2 rounded-full bg-black/[0.06] ${className}`}>
    <div className="h-full" style={{ width: `${fill}%` }}>
      <div className="h-full origin-left rounded-full bg-linear-to-r from-[#a6ecc2] via-[#00c94f] to-[#ffb86b] motion-safe:animate-meter" />
    </div>
  </div>
);

// --- Trade Financing: a supplier financing request, approved by AI ---------

const CREDIT_CHECKS = [
  { label: "Revenue data", value: <Pill>Verified</Pill> },
  { label: "Trade history", value: <Pill>Strong</Pill> },
  {
    label: "Credit score",
    value: <span className="text-[13px] font-semibold">742</span>,
  },
];

export const TradeFinancingVisual = () => (
  <div className="flex w-full max-w-[360px] flex-col self-center lg:mt-8 lg:self-start">
    <Frag className="relative z-10 shadow-[0_4px_14px_-8px_rgba(10,24,16,0.1)]">
      <div className="flex items-center justify-between gap-3">
        <p className="font-sans text-[30px] leading-none font-semibold tracking-[-0.01em]">
          $120,000.00
        </p>
        <span className="text-[12px] font-medium text-muted">PO-2291</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {[
          ["Term", "60 days"],
          ["Fee", "1.8%"],
        ].map(([label, value]) => (
          <div
            key={label}
            className="rounded-[10px] border border-black/[0.07] px-3 py-2"
          >
            <p className="text-[11px] text-muted">{label}</p>
            <p className="text-[13px] font-medium">{value}</p>
          </div>
        ))}
      </div>
    </Frag>

    {/* Tucked just under the request, on the same axis. */}
    <Frag className="mx-3 -mt-3 pt-6">
      <div className="flex items-center justify-between">
        <p className="font-sans text-[16px] font-semibold">AI credit check</p>
        <span className="font-mono text-[10px] tracking-[0.1em] text-muted">
          ASSESSING
        </span>
      </div>
      <Meter className="mt-3" />
      <div className="mt-2 divide-y divide-black/[0.06]">
        {CREDIT_CHECKS.map((check, i) => (
          <div
            key={check.label}
            className="flex items-center justify-between py-2.5 motion-safe:animate-rise"
            style={delay(0.6 + i * 0.6)}
          >
            <span className="text-[12px] text-muted">{check.label}</span>
            {check.value}
          </div>
        ))}
      </div>
      <div
        className="mt-2 flex items-center justify-center gap-2 rounded-[10px] border border-brand-dark bg-brand py-2.5 text-[13px] font-semibold text-white motion-safe:animate-rise"
        style={delay(2.6)}
      >
        <RiCheckLine className="size-4 shrink-0" />
        Approved in 4 minutes
      </div>
    </Frag>
  </div>
);

// --- Global Payments: payments arcing over a dotted globe -------------------

export const GlobalPaymentsVisual = () => (
  <div className="absolute inset-0">
    <InteractiveGlobe variant="card" />
  </div>
);

// --- Smart Yield: a balance earning daily, with earnings ticking up --------

const DAILY_YIELD = [
  32, 40, 36, 48, 44, 52, 58, 50, 62, 66, 60, 72, 78, 88,
].map((height, i) => ({ id: `day-${i}`, height, delay: i * 0.07 }));

// The "Earned today" strip breaks out past the card's edges to stand out.
export const SmartYieldVisual = () => (
  <Frag dark className="w-full max-w-[360px] self-center lg:mt-8 lg:self-start">
    <div>
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 font-sans text-[15px] font-semibold">
          <span className="grid size-6 place-items-center rounded-[7px] border border-brand text-[12px] font-bold text-brand">
            G
          </span>
          Smart Yield
        </p>
        <span className="rounded-full border border-brand/40 bg-brand/15 px-2 py-0.5 text-[11px] font-medium text-brand">
          8.2% APY
        </span>
      </div>
      <p className="mt-5 text-[12px] text-white/50">Balance</p>
      <p className="font-sans text-[32px] leading-tight font-semibold tracking-[-0.01em]">
        $84,250.00
        <span className="ml-2 text-[13px] font-medium tracking-normal text-white/50">
          USDC
        </span>
      </p>
    </div>

    <div className="-mx-7 mt-4 flex items-center justify-between rounded-[12px] border border-brand/40 bg-[#12251a] px-4 py-3">
      <span>
        <span className="block text-[12px] text-white/70">Earned today</span>
        <span className="mt-0.5 block text-[11px] font-medium text-brand">
          +0.027%
        </span>
      </span>
      <LiveEarnings
        to={23.08}
        className="font-sans text-[20px] font-semibold tracking-[-0.01em] text-brand"
      />
    </div>

    <div>
      <p className="mt-5 text-[12px] text-white/50">Daily yield · 14 days</p>
      <div className="mt-2 flex h-24 items-end gap-1.5">
        {DAILY_YIELD.map((bar) => (
          <div
            key={bar.id}
            className="flex-1 origin-bottom rounded-[3px] bg-linear-to-t from-[#00873a] to-[#2fdc78] motion-safe:animate-grow"
            style={{ height: `${bar.height}%`, ...delay(bar.delay) }}
          />
        ))}
      </div>
    </div>
  </Frag>
);

// --- Smart Invoicing: an invoice, with AI's read on the customer ------------

// Like Smart Yield: the AI insight breaks out past the card's edges like a
// notification.
export const SmartInvoicingVisual = () => (
  <Frag className="w-full max-w-[310px] self-center lg:self-start">
    <div>
      <div className="flex items-start justify-between">
        <div>
          <p className="font-sans text-[17px] font-semibold">Invoice</p>
          <p className="text-[11px] text-muted">INV-1042 · Due Jun 30</p>
        </div>
        <span className="grid size-8 place-items-center rounded-[8px] border border-brand/25 bg-brand/10 text-[11px] font-bold text-brand">
          G
        </span>
      </div>
      <p className="mt-4 text-[11px] text-muted">Billed to</p>
      <p className="text-[13px] font-medium">Lagos Agro Ltd</p>
      <div className="mt-3 space-y-1.5 border-y border-black/[0.06] py-3 text-[12px]">
        <p className="flex justify-between">
          <span className="text-muted">Cocoa beans · 20 t</span>
          <span>$9,800.00</span>
        </p>
        <p className="flex justify-between">
          <span className="text-muted">Freight &amp; insurance</span>
          <span>$2,600.00</span>
        </p>
      </div>
      <p className="mt-3 flex items-center justify-between">
        <span className="text-[12px] text-muted">Total</span>
        <span className="font-sans text-[20px] font-semibold">$12,400.00</span>
      </p>
    </div>

    <div
      className="-mx-7 mt-4 flex items-center gap-3 rounded-[14px] border border-brand/30 bg-white p-3 motion-safe:animate-rise"
      style={delay(0.6)}
    >
      <svg aria-hidden="true" className="absolute size-0">
        <defs>
          <linearGradient id="ai-sparkle" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#00c94f" />
            <stop offset="1" stopColor="#ffb86b" />
          </linearGradient>
        </defs>
      </svg>
      <RiSparkling2Fill color="url(#ai-sparkle)" className="size-8 shrink-0" />
      <span>
        <span className="block font-sans text-[15px] font-semibold">
          AI insight
        </span>
        <span className="block text-[12px] leading-snug text-muted">
          Lagos Agro Ltd usually pays 9 days late
        </span>
      </span>
    </div>
  </Frag>
);

// --- Seamless API: autocomplete picks financing, and the call types itself -

type Token = [text: string, colour: string];

const KEYWORD = "text-[#c4b5fd]";
const FN = "text-[#7dd3fc]";
const STRING = "text-[#86efac]";
const NUMBER = "text-[#fbbf77]";
const PLAIN = "text-white";
const PUNCT = "text-white/50";

// Written before the sequence starts; line 4 ends where the cursor sits.
// Lines stay within 30 characters so the editor fits a phone.
const CODE_BEFORE: Token[][] = [
  [
    ["const ", KEYWORD],
    ["glade", PLAIN],
    [" = ", PUNCT],
    ["require", FN],
    ["(", PUNCT],
  ],
  [["  'gladefinance'", STRING]],
  [
    [")(", PUNCT],
    ["'sk_test_4eC39HqLyjWD'", STRING],
    [");", PUNCT],
  ],
  [
    ["await ", KEYWORD],
    ["glade.", PLAIN],
  ],
];

// Typed in once "financing" is picked from the autocomplete.
const COMPLETION: Token[] = [
  ["financing", PLAIN],
  [".", PUNCT],
  ["create", FN],
  ["({", PUNCT],
];

// The rest of the call, typed line by line after the completion.
const CODE_AFTER: Token[][] = [
  [
    ["  amount", PLAIN],
    [": ", PUNCT],
    ["25000", NUMBER],
    [",", PUNCT],
  ],
  [
    ["  currency", PLAIN],
    [": ", PUNCT],
    ["'usdc'", STRING],
    [",", PUNCT],
  ],
  [
    ["  supplier", PLAIN],
    [": ", PUNCT],
    ["'sup_shenzhen'", STRING],
    [",", PUNCT],
  ],
  [["});", PUNCT]],
];

const COMMAND = "node server.js";
const OUTPUT = ["✓ Financing approved", "✓ $25,000 sent to supplier"];

const SDK_METHODS = [
  "paymentSessions",
  "invoices",
  "financing",
  "cards",
  "yield",
];

// Typing schedule, in seconds: each piece starts once the previous finishes.
const CHAR_S = 0.022;
const charCount = (tokens: Token[]) =>
  tokens.reduce((n, [text]) => n + text.length, 0);
const COMPLETION_AT = 1.9;
const AFTER_AT: number[] = [];
let typedUntil = COMPLETION_AT + charCount(COMPLETION) * CHAR_S;
for (const line of CODE_AFTER) {
  AFTER_AT.push(typedUntil + 0.1);
  typedUntil += 0.1 + charCount(line) * CHAR_S;
}
const COMMAND_AT = typedUntil + 0.3;
const OUTPUT_AT = [COMMAND_AT + COMMAND.length * CHAR_S + 0.35];
OUTPUT_AT.push(OUTPUT_AT[0] + OUTPUT[0].length * CHAR_S + 0.15);

// Reveals its text one character at a time from `at`. At rest (and with
// reduced motion) the text is simply there.
const Typed = ({
  chars,
  at,
  children,
}: {
  chars: number;
  at: number;
  children: ReactNode;
}) => (
  <span
    className="inline-block overflow-hidden whitespace-pre align-top motion-safe:typewriter"
    style={
      {
        "--type-steps": chars,
        "--type-duration": `${Math.round(chars * CHAR_S * 1000)}ms`,
        // A little slack for glyphs wider than 1ch (✓, ·).
        "--type-width": `${chars + 2}ch`,
        animationDelay: `${at}s`,
      } as CSSProperties
    }
  >
    {children}
  </span>
);

const Tokens = ({ tokens }: { tokens: Token[] }) =>
  tokens.map(([text, colour]) => (
    <span key={text} className={colour}>
      {text}
    </span>
  ));

const CODE_LINE = "flex h-6 items-center whitespace-pre";

const LineNumber = ({ n }: { n: number }) => (
  <span className="w-(--gutter) shrink-0 text-white/25">{n}</span>
);

export const ApiVisual = () => (
  <div className="w-full max-w-[560px] self-center overflow-hidden rounded-[16px] border border-white/10 bg-[#0c0f0d] font-mono text-[11px] text-white sm:text-[13px]">
    <div className="flex items-center gap-1.5 border-b border-white/10 px-4 py-2.5">
      <span className="size-2.5 rounded-full bg-white/15" />
      <span className="size-2.5 rounded-full bg-white/15" />
      <span className="size-2.5 rounded-full bg-white/15" />
      <span className="ml-3 rounded-[6px] bg-white/[0.06] px-2 py-0.5 font-inter text-[12px] text-white/80">
        server.js
      </span>
    </div>

    {/* Tighter padding and gutter on phones keep the longest line inside. */}
    <div className="relative px-(--pad) py-4 [--gutter:1.5rem] [--pad:0.75rem] sm:[--gutter:1.75rem] sm:[--pad:1rem]">
      {CODE_BEFORE.map((line, i) => (
        <div key={`before-${i + 1}`} className={CODE_LINE}>
          <LineNumber n={i + 1} />
          <Tokens tokens={line} />
          {i === CODE_BEFORE.length - 1 && (
            <>
              <Typed chars={charCount(COMPLETION)} at={COMPLETION_AT}>
                <Tokens tokens={COMPLETION} />
              </Typed>
              {/* Cursor while the autocomplete is open; gone once typing moves on. */}
              <span
                className="invisible opacity-0 motion-safe:animate-vanish"
                style={delay(AFTER_AT[0])}
              >
                <span className="ml-px block h-4 w-[2px] bg-white motion-safe:animate-caret" />
              </span>
            </>
          )}
        </div>
      ))}
      {CODE_AFTER.map((line, i) => (
        <div key={`after-${i + 1}`} className={CODE_LINE}>
          <LineNumber n={CODE_BEFORE.length + i + 1} />
          <Typed chars={charCount(line)} at={AFTER_AT[i]}>
            <Tokens tokens={line} />
          </Typed>
        </div>
      ))}
      <div className={CODE_LINE}>
        <LineNumber n={CODE_BEFORE.length + CODE_AFTER.length + 1} />
      </div>

      {/* Autocomplete under "await glade.", closing once financing is picked.
          In a narrow editor it slides left to stay inside, as real ones do. */}
      <div
        className="absolute top-[112px] invisible w-[210px] rounded-[8px] border border-white/10 bg-[#161b18] p-1 opacity-0 motion-safe:animate-vanish"
        style={{
          ...delay(1.7),
          left: "min(var(--pad) + var(--gutter) + 12ch, 100% - 210px - 0.5rem)",
        }}
      >
        <span className="absolute inset-x-1 top-1 h-6 rounded-[5px] bg-brand/25 motion-safe:animate-pick" />
        {SDK_METHODS.map((method) => (
          <p
            key={method}
            className="relative flex h-6 items-center justify-between px-2"
          >
            {method}
            <span className="text-[11px] text-white/30">resource</span>
          </p>
        ))}
      </div>
    </div>

    <div className="border-t border-white/10 bg-[#080a09] px-4 py-3.5 text-[12px]">
      <p className="flex">
        <span className="text-white/40">$&nbsp;</span>
        <Typed chars={COMMAND.length} at={COMMAND_AT}>
          {COMMAND}
        </Typed>
      </p>
      {OUTPUT.map((line, i) => (
        <p key={line} className="mt-1 flex text-[#4ade80]">
          <Typed chars={line.length} at={OUTPUT_AT[i]}>
            {line}
          </Typed>
        </p>
      ))}
    </div>
  </div>
);

// --- Card & Expense: a card, its limit, and spend sorted by AI -------------

const SPEND = [
  { merchant: "Maersk Line", category: "Logistics", amount: "$3,420.00" },
  { merchant: "AWS", category: "Software", amount: "$1,180.00" },
  { merchant: "Shell", category: "Fuel", amount: "$640.00" },
];

export const CardExpenseVisual = () => (
  <div className="w-full max-w-[310px] self-center font-inter lg:self-start">
    {/* A stack of cards: two more peek out above the Visa card. */}
    <div className="relative pt-6">
      <div className="absolute inset-x-7 top-0 aspect-[1.586] rounded-[16px] border border-[#cdeedb] bg-[#e3f6ea]" />
      <div className="absolute inset-x-3.5 top-3 aspect-[1.586] rounded-[17px] border border-[#cdeedb] bg-[#e3f6ea]" />
      <div className="relative flex aspect-[1.586] w-full flex-col justify-between rounded-[18px] bg-[#072e19] bg-[url(/dither/cards.svg)] bg-cover bg-center p-5 text-white">
        <div className="flex items-start justify-between">
          <span className="font-sans text-[15px] font-semibold">
            Gladefinance
          </span>
          <RiWifiLine
            aria-hidden="true"
            className="size-5 rotate-90 opacity-80"
          />
        </div>
        <p className="text-[16px] tracking-[0.18em]">•••• •••• •••• 4821</p>
        <div className="flex items-end justify-between text-[11px]">
          <span>
            <span className="block opacity-70">Cardholder</span>
            <span className="block text-[13px] font-medium">ADA OKAFOR</span>
          </span>
          <span className="text-[18px] font-bold italic">VISA</span>
        </div>
      </div>
    </div>

    <Frag className="mt-3">
      <div className="flex items-center justify-between">
        <p className="font-sans text-[15px] font-semibold">Monthly limit</p>
        <p className="text-[12px] text-muted">
          <span className="font-semibold text-ink">$14,200</span> / $20,000
        </p>
      </div>
      <Meter fill={71} className="mt-2" />
      <ul className="mt-3 space-y-2.5">
        {SPEND.map((row, i) => (
          <li
            key={row.merchant}
            className="flex items-center gap-3 motion-safe:animate-rise"
            style={delay(0.8 + i * 0.6)}
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-full border border-black/10 bg-black/[0.05] text-[12px] font-semibold">
              {row.merchant[0]}
            </span>
            <span className="flex-1">
              <span className="block text-[13px] font-medium">
                {row.merchant}
              </span>
              <span className="mt-1 inline-flex items-center gap-1 ai-tag rounded-full px-2 py-0.5 text-[11px] text-brand">
                <RiSparkling2Fill className="size-3 shrink-0" />
                {row.category}
              </span>
            </span>
            <span className="text-[13px] font-semibold">−{row.amount}</span>
          </li>
        ))}
      </ul>
    </Frag>
  </div>
);
