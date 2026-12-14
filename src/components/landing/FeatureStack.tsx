"use client";

import { type ReactNode, useEffect, useRef } from "react";

// How far an item recedes once the next one has slid over it.
const SCALE_DROP = 0.05;
// Where cards pin on phones, from the top (and bottom) of the screen.
const PHONE_INSET = 16;

/**
 * Sticky stacking: each item pins near the top and the next one slides over
 * it, while the covered item shrinks back and fades away, so nothing shows
 * through the gaps of the item on top. On desktop the items are whole rows;
 * on phones, where a row's cards sit one above the other, the rows drop out
 * of the layout (display: contents) and the cards stack one by one.
 */
export const FeatureStack = ({
  rows,
}: {
  rows: { id: string; cards: { id: string; content: ReactNode }[] }[];
}) => {
  const rowRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;

    const present = (els: (HTMLDivElement | null)[]) =>
      els.filter((el): el is HTMLDivElement => el !== null);

    const recede = (els: HTMLDivElement[], animate: boolean) => {
      els.forEach((el, i) => {
        const next = els[i + 1];
        let progress = 0;
        if (animate && next) {
          // 0 while the next item is a full item-height away, 1 once it has
          // pinned on top of this one.
          const gap =
            next.getBoundingClientRect().top - el.getBoundingClientRect().top;
          progress = Math.min(1, Math.max(0, 1 - gap / el.offsetHeight));
        }
        el.style.transform = progress
          ? `scale(${1 - SCALE_DROP * progress})`
          : "";
        el.style.opacity = progress ? String(1 - progress) : "";
      });
    };

    const update = () => {
      frame = 0;
      const animate = !reducedMotion.matches;
      const rowEls = present(rowRefs.current);
      const cardEls = present(cardRefs.current);
      recede(desktop.matches ? rowEls : cardEls, animate);
      recede(desktop.matches ? cardEls : rowEls, false);
    };

    // A card taller than the screen pins by its bottom edge instead, so it
    // is seen in full before the next one covers it.
    const place = () => {
      for (const card of present(cardRefs.current)) {
        card.style.top = desktop.matches
          ? ""
          : `${Math.min(PHONE_INSET, window.innerHeight - card.offsetHeight - PHONE_INSET)}px`;
      }
      update();
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    place();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", place);
    desktop.addEventListener("change", place);
    reducedMotion.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", place);
      desktop.removeEventListener("change", place);
      reducedMotion.removeEventListener("change", schedule);
    };
  }, []);

  let cardIndex = 0;
  return (
    <div className="flex flex-col gap-6 lg:block">
      {rows.map((row, i) => (
        <div
          key={row.id}
          ref={(el) => {
            rowRefs.current[i] = el;
          }}
          className="contents origin-top lg:sticky lg:top-24 lg:mb-[14vh] lg:grid lg:h-[min(660px,calc(100dvh-8rem))] lg:grid-cols-[2fr_1fr] lg:gap-4 lg:will-change-transform lg:last:mb-0"
        >
          {row.cards.map((card) => {
            const index = cardIndex++;
            return (
              <div
                key={card.id}
                ref={(el) => {
                  cardRefs.current[index] = el;
                }}
                className="sticky top-4 origin-top will-change-transform lg:static lg:will-change-auto"
              >
                {card.content}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};
