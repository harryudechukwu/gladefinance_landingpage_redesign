import { Ri24HoursLine, RiCashLine, RiFlashlightFill } from "@remixicon/react";
import { FlowDiagram } from "./FlowDiagram";

const FEATURES = [
  { text: "Fiat or Stablecoin? Your Choice", Icon: RiCashLine },
  { text: "Fast and Affordable Transactions", Icon: RiFlashlightFill },
  { text: "24/7 Settlement, No Banking Hours", Icon: Ri24HoursLine },
];

export const MoveMoney = () => (
  <section className="mx-auto grid min-h-dvh w-full max-w-[1440px] content-center items-center gap-12 px-6 py-20 lg:grid-cols-[456px_1fr] lg:gap-20 lg:px-[72px]">
    <div>
      <h2 className="text-[38px] leading-[0.95] font-semibold tracking-[-0.01em] text-ink md:text-[48px] md:leading-[0.9]">
        Move Money
        <br /> Instantly, Anywhere
      </h2>
      <p className="mt-5 font-inter text-base leading-[1.4] text-muted md:text-lg md:leading-[1.23]">
        Gladefinance powers global trade with instant liquidity and payments
        through stablecoin and fiat rails, connecting importers and exporters
        worldwide.
      </p>
      <ul className="mt-10 space-y-4 font-inter text-base text-ink md:text-lg">
        {FEATURES.map(({ text, Icon }) => (
          <li key={text} className="flex items-center gap-4">
            <span className="text-brand">
              <Icon aria-hidden="true" className="size-5 shrink-0" />
            </span>
            {text}
          </li>
        ))}
      </ul>
    </div>

    <FlowDiagram />
  </section>
);
