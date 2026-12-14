import { RiArrowRightUpLine } from "@remixicon/react";
import { DEMO_URL } from "./links";

// Closing call to action: a dark green card in the Markets section's colour,
// copy from gladefinance.co, over a pixel-dithered sunrise rising from its
// bottom edge (public/dither/cta.svg, drawn at its natural size so the
// pixels stay crisp, and cropped by narrower cards).
export const CallToAction = () => (
  <section id="contact" className="bg-white">
    <div className="mx-auto w-full max-w-[1440px] px-6 pb-24 lg:px-[72px] lg:pb-32">
      <div className="rounded-[28px] bg-[#06200f] bg-[url(/dither/cta.svg)] bg-bottom bg-no-repeat px-6 py-20 text-center text-white md:py-24 lg:py-28">
        <h2 className="text-[38px] leading-[0.95] font-semibold tracking-[-0.01em] md:text-[48px] md:leading-[0.9]">
          Ready to Take Control of Your
          <br /> <span className="text-[#00c94f]">Business Finances?</span>
        </h2>
        <p className="mx-auto mt-5 max-w-[560px] font-inter text-base leading-[1.5] text-white/70 md:text-lg">
          Move faster, access instant capital, and pay smarter. Start with
          Gladefinance today — it only takes a few minutes.
        </p>
        <a
          href={DEMO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-8 inline-flex h-[50px] items-center gap-2 rounded-[7px] border border-brand-dark bg-brand px-9 text-xl font-medium text-white transition-colors hover:bg-brand-dark"
        >
          Book a Demo
          <RiArrowRightUpLine aria-hidden="true" className="size-5" />
        </a>
      </div>
    </div>
  </section>
);
