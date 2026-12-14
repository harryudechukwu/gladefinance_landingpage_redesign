import { RiPhoneFill } from "@remixicon/react";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { InteractiveGlobe } from "./globe/InteractiveGlobe";
import { HeroHeadline } from "./HeroHeadline";
import { DEMO_URL } from "./links";

// All twelve partner logos from gladefinance.co, in the site's order.
// Rendered heights on desktop; widths follow each file's aspect ratio.
const PARTNERS = [
  {
    name: "Partner",
    src: "/logos/partners/partner-1.png",
    width: 68,
    height: 68,
    displayHeight: 30,
  },
  {
    name: "aero",
    src: "/logos/partners/aero.png",
    width: 117,
    height: 41,
    displayHeight: 28,
  },
  {
    name: "AltSchool",
    src: "/logos/partners/altschool.png",
    width: 97,
    height: 50,
    displayHeight: 24,
  },
  {
    name: "Arik Air",
    src: "/logos/partners/arik.png",
    width: 117,
    height: 35,
    displayHeight: 28,
  },
  {
    name: "Bridge",
    src: "/logos/partners/bridge.png",
    width: 117,
    height: 32,
    displayHeight: 28,
  },
  {
    name: "Partner",
    src: "/logos/partners/partner-6.png",
    width: 67,
    height: 68,
    displayHeight: 26,
  },
  {
    name: "Circle",
    src: "/logos/partners/circle.png",
    width: 150,
    height: 38,
    displayHeight: 28,
  },
  {
    name: "Lendha",
    src: "/logos/partners/lendha.png",
    width: 130,
    height: 58,
    displayHeight: 28,
  },
  {
    name: "payForce",
    src: "/logos/partners/payforce.png",
    width: 134,
    height: 32,
    displayHeight: 28,
  },
  {
    name: "Realforte",
    src: "/logos/partners/realforte.png",
    width: 164,
    height: 27,
    displayHeight: 24,
  },
  {
    name: "Tradelenda",
    src: "/logos/partners/tradelenda.png",
    width: 158,
    height: 34,
    displayHeight: 26,
  },
  {
    name: "ThriveAgric",
    src: "/logos/partners/thriveagric.png",
    width: 135,
    height: 41,
    displayHeight: 30,
  },
];

// The marquee repeats the row so it never runs dry; one row is wider than
// half of even a very wide screen, so three copies always cover the view.
const COPIES = [0, 1, 2];

export const Hero = () => (
  <section className="overflow-x-clip px-6 pt-16 text-center lg:pt-[104px]">
    <HeroHeadline />

    <Link
      href={DEMO_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-8 inline-flex h-[50px] items-center gap-2 rounded-[7px] border border-brand-dark bg-brand px-9 text-xl font-medium text-white transition-colors hover:bg-brand-dark"
    >
      <RiPhoneFill aria-hidden="true" className="size-4" />
      Talk to the sales
    </Link>

    {/* Partner logos drifting left, pausing on hover. On desktop the strip
        sits 70px in from the viewport edges (the hero already pads 24px), and
        both ends fade out. With reduced motion the first copy simply wraps,
        centred, unfaded. */}
    <div className="mt-16 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)] motion-reduce:[mask-image:none] lg:mx-[calc(70px-1.5rem)] lg:mt-[104px]">
      <div className="flex w-max motion-safe:animate-marquee motion-safe:hover:[animation-play-state:paused] motion-reduce:w-full">
        {COPIES.map((copy) => (
          <ul
            key={copy}
            aria-label={copy ? undefined : "Partners"}
            aria-hidden={copy ? true : undefined}
            className={`flex shrink-0 items-center gap-x-14 pr-14 lg:gap-x-20 lg:pr-20 motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-6 ${copy ? "motion-reduce:hidden" : ""}`}
          >
            {PARTNERS.map((partner) => (
              <li key={partner.src} className="shrink-0">
                <Image
                  src={partner.src}
                  alt={copy ? "" : partner.name}
                  width={partner.width}
                  height={partner.height}
                  style={
                    {
                      "--logo-h": `${partner.displayHeight}px`,
                    } as CSSProperties
                  }
                  className="h-[calc(var(--logo-h)*0.8)] w-auto grayscale lg:h-(--logo-h)"
                />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>

    {/* Top of the globe only, fading out at the bottom edge of the hero. The
        globe sits ~9% of the width below the top edge, which supplies the gap to
        the logos. On phones it bleeds past the edges so it still reads large. */}
    <div className="relative left-1/2 mt-6 aspect-[1006/460] w-[160%] max-w-[1006px] -translate-x-1/2 overflow-hidden [mask-image:linear-gradient(to_bottom,black_60%,transparent)] sm:w-full lg:mt-0">
      <InteractiveGlobe />
    </div>
  </section>
);
