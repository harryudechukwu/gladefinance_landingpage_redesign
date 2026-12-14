import Image from "next/image";
import type { CSSProperties } from "react";

// Logos from gladefinance.co. Display heights are tuned by eye so the marks
// carry similar weight despite their different shapes.
const INVESTORS = [
  {
    name: "Techstars",
    src: "/logos/investors/techstars.png",
    width: 224,
    height: 45,
    displayHeight: 34,
  },
  {
    name: "Baobab Network",
    src: "/logos/investors/baobab.png",
    width: 183,
    height: 45,
    displayHeight: 40,
  },
  {
    name: "angel+",
    src: "/logos/investors/angel-plus.png",
    width: 174,
    height: 55,
    displayHeight: 38,
  },
  {
    name: "Seedstars",
    src: "/logos/investors/seedstars.png",
    width: 271,
    height: 38,
    displayHeight: 30,
  },
  {
    name: "Ground Squirrel Ventures",
    src: "/logos/investors/ground-squirrel.png",
    width: 447,
    height: 160,
    displayHeight: 44,
  },
];

export const Investors = () => (
  <section id="investors" className="bg-white">
    <div className="mx-auto w-full max-w-[1440px] px-6 py-24 text-center lg:px-[72px] lg:py-32">
      <h2 className="text-[38px] leading-[0.95] font-semibold tracking-[-0.01em] text-ink md:text-[48px] md:leading-[0.9]">
        Backed and <span className="text-brand">Supported by the Best</span>
      </h2>
      <p className="mx-auto mt-5 max-w-[560px] font-inter text-base leading-[1.5] text-muted md:text-lg">
        We’re proud to be supported by leading investors, partners, and
        institutions shaping the future of global finance.
      </p>

      <ul
        aria-label="Investors"
        className="mx-auto mt-12 flex max-w-[1100px] flex-wrap items-center justify-center gap-x-12 gap-y-8 lg:mt-16 lg:gap-x-16"
      >
        {INVESTORS.map((investor) => (
          <li key={investor.src}>
            <Image
              src={investor.src}
              alt={investor.name}
              width={investor.width}
              height={investor.height}
              style={
                { "--logo-h": `${investor.displayHeight}px` } as CSSProperties
              }
              className="h-[calc(var(--logo-h)*0.8)] w-auto lg:h-(--logo-h)"
            />
          </li>
        ))}
      </ul>
    </div>
  </section>
);
