"use client";

import { Fragment, useEffect, useState } from "react";

// Each line is a designed desktop line break; phones wrap naturally.
const SLIDES = [
  {
    heading: [
      "Global trade financing infrastructure,",
      "powered by stablecoin & AI",
    ],
    sub: [
      "The only all-in-one platform for importers, exporters, and financial institutions,",
      "delivering AI-driven financing, global payments, yield, spend management, and more.",
    ],
  },
  {
    heading: [
      "The onchain infrastructure for",
      "instant global trade finance.",
    ],
    sub: [
      "Powering AI-driven working capital, invoice financing, letters of credit, payments,",
      "yield, and spend management for importers, exporters, and financial institutions.",
    ],
  },
].map((slide) => ({
  ...slide,
  words: slide.heading.flatMap((line, l) =>
    line.split(" ").map((text, w) => ({
      id: `${l}-${w}`,
      text,
      breakBefore: l > 0 && w === 0,
    })),
  ),
}));

const HOLD_MS = 6500;
const EXIT_MS = 650;
const WORD_STAGGER_MS = 45;
const EXIT_STAGGER_MS = 20;

/** Hero heading + subheading that reveal word by word and rotate. */
export const HeroHeadline = () => {
  const [active, setActive] = useState(0);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const next = (active + 1) % SLIDES.length;
    const leave = setTimeout(() => setLeaving(true), HOLD_MS);
    const swap = setTimeout(() => {
      setActive(next);
      setLeaving(false);
    }, HOLD_MS + EXIT_MS);
    return () => {
      clearTimeout(leave);
      clearTimeout(swap);
    };
  }, [active]);

  // Slides share one grid cell, so the block is always as tall as the
  // tallest slide and nothing below jumps when they swap.
  return (
    <>
      <h1 className="mx-auto grid text-[38px] leading-[1.05] font-semibold tracking-[-0.01em] text-balance text-ink md:text-[48px] md:leading-[1.03]">
        {SLIDES.map((slide, i) => {
          const current = i === active;
          return (
            <span
              key={slide.heading[0]}
              aria-hidden={!current}
              className={`[grid-area:1/1] ${current ? "" : "invisible"}`}
            >
              {slide.words.map((word, w) => (
                <Fragment key={word.id}>
                  {word.breakBefore && <br className="hidden md:inline" />}
                  <span
                    className={`inline-block ${
                      current
                        ? leaving
                          ? "motion-safe:animate-word-out"
                          : "motion-safe:animate-word-in"
                        : ""
                    }`}
                    style={{
                      animationDelay: `${w * (leaving ? EXIT_STAGGER_MS : WORD_STAGGER_MS)}ms`,
                    }}
                  >
                    {word.text}
                  </span>{" "}
                </Fragment>
              ))}
            </span>
          );
        })}
      </h1>

      <p className="mx-auto mt-4 grid max-w-[760px] font-inter text-base leading-[1.45] text-balance text-muted md:text-lg md:leading-[1.35]">
        {SLIDES.map((slide, i) => {
          const current = i === active;
          return (
            <span
              key={slide.sub[0]}
              aria-hidden={!current}
              className={`[grid-area:1/1] ${
                current
                  ? leaving
                    ? "motion-safe:animate-word-out"
                    : "motion-safe:animate-copy-in"
                  : "invisible"
              }`}
            >
              {slide.sub.map((line, l) => (
                <Fragment key={line}>
                  {l > 0 && <br className="hidden md:inline" />}
                  {line}{" "}
                </Fragment>
              ))}
            </span>
          );
        })}
      </p>
    </>
  );
};
