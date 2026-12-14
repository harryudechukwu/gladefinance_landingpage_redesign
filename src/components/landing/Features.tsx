import type { ReactNode } from "react";
import { FeatureStack } from "./FeatureStack";
import {
  ApiVisual,
  CardExpenseVisual,
  GlobalPaymentsVisual,
  SmartInvoicingVisual,
  SmartYieldVisual,
  TradeFinancingVisual,
} from "./FeatureVisuals";
import { PlayOnView } from "./PlayOnView";

type Feature = {
  title: string;
  body: string;
  Visual: () => ReactNode;
};

// Copy condensed from each card's bullet points on gladefinance.co. Each row
// pairs a wide card (2/3) with a narrow one (1/3).
const ROWS: { id: string; wide: Feature; narrow: Feature }[] = [
  {
    id: "capital-payments",
    wide: {
      title: "Trade Financing",
      body: "Access capital to secure or ship goods globally. Get instant letters of credit and invoice financing for supplier payments, approved fast with your revenue data and AI credit scoring.",
      Visual: TradeFinancingVisual,
    },
    narrow: {
      title: "Global Payments",
      body: "Make fast, low-fee payments to over 150 countries in stablecoin or fiat, and track every transfer in real time.",
      Visual: GlobalPaymentsVisual,
    },
  },
  {
    id: "yield-invoicing",
    wide: {
      title: "Smart Yield",
      body: "Earn yield on idle cash through low-risk, vetted instruments, with transparent daily returns and full liquidity to withdraw anytime.",
      Visual: SmartYieldVisual,
    },
    narrow: {
      title: "Smart Invoicing",
      body: "Create smart trade invoices in seconds and let AI flag trends and late payers before they hurt your cash flow.",
      Visual: SmartInvoicingVisual,
    },
  },
  {
    id: "api-cards",
    wide: {
      title: "Seamless API",
      body: "Build custom checkout flows and embed payments, financing and credit into your product with one developer-first API.",
      Visual: ApiVisual,
    },
    narrow: {
      title: "Card & Expense Management",
      body: "Issue virtual or physical cards with custom limits and export clean, AI-categorised reports for accounting and audits.",
      Visual: CardExpenseVisual,
    },
  },
];

// Heading and subheading on top; the product UI below, cropped by the card's
// bottom edge, over two faint green glows drifting at the bottom.
const FeatureCard = ({ title, body, Visual }: Feature) => (
  <article className="relative isolate flex h-full flex-col overflow-hidden rounded-[28px] border border-[#cdeedb] bg-white">
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10"
    >
      <div className="absolute -inset-x-1/4 -bottom-1/4 h-3/4 bg-[radial-gradient(ellipse_at_center,rgba(0,201,79,0.14),transparent_65%)] motion-safe:animate-glow-a" />
      <div className="absolute -right-1/4 -bottom-1/3 h-2/3 w-3/4 bg-[radial-gradient(ellipse_at_center,rgba(140,225,60,0.12),transparent_65%)] motion-safe:animate-glow-b" />
    </div>
    <div className="px-6 pt-7 lg:px-8 lg:pt-8">
      <h3 className="text-[28px] leading-[0.95] font-semibold tracking-[-0.01em] text-ink lg:text-[32px]">
        {title}
      </h3>
      <p className="mt-3 max-w-[520px] font-inter text-base leading-[1.5] text-muted">
        {body}
      </p>
    </div>
    <PlayOnView className="relative mt-4 flex min-h-[400px] flex-1 justify-center overflow-hidden px-6 py-10 lg:pt-4 lg:pb-0">
      <Visual />
    </PlayOnView>
  </article>
);

// Full-width light green band; content keeps the nav's 72px gutter.
export const Features = () => (
  <section id="features" className="bg-[#f3fbf6]">
    <div className="mx-auto w-full max-w-[1440px] px-6 py-24 lg:px-[72px] lg:py-32">
      <div className="text-center">
        <h2 className="text-[38px] leading-[0.95] font-semibold tracking-[-0.01em] text-ink md:text-[48px] md:leading-[0.9]">
          One Borderless Platform
          <br /> for Global Business
        </h2>
        <p className="mx-auto mt-5 max-w-[560px] font-inter text-base leading-[1.5] text-muted md:text-lg">
          Gladefinance removes friction from global trade financing. Access
          instant capital, move money seamlessly, earn yield, issue cards, and
          manage spend — all in one platform powered by stablecoin and AI.
        </p>
      </div>

      <div className="mt-14 lg:mt-20">
        <FeatureStack
          rows={ROWS.map(({ id, wide, narrow }) => ({
            id,
            cards: [wide, narrow].map((feature) => ({
              id: feature.title,
              content: <FeatureCard {...feature} />,
            })),
          }))}
        />
      </div>
    </div>
  </section>
);
