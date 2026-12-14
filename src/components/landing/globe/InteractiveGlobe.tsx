"use client";

import { useEffect, useRef } from "react";
import { createGlobe, type GlobeVariant } from "./globeRenderer";

// Payments the card globe's tag cycles through, one per beam it rides.
const PAYMENTS = [
  ["$25,000", "USDC"],
  ["$8,420", "USDT"],
  ["$112,000", "USDC"],
  ["€14,800", "EURC"],
  ["$3,150", "PYUSD"],
] as const;

/** Dotted globe with live payment routes. Fills its parent. */
export const InteractiveGlobe = ({
  variant = "hero",
}: {
  variant?: GlobeVariant;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    return createGlobe(canvasRef.current, {
      reducedMotion,
      variant,
      label: labelRef.current
        ? { el: labelRef.current, payments: PAYMENTS }
        : undefined,
    });
  }, [variant]);

  return (
    <>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Globe showing payments moving between global trade hubs"
        className="absolute inset-0 size-full opacity-0 transition-opacity duration-700"
      />
      {variant === "card" && (
        <div
          ref={labelRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 flex items-center gap-1.5 rounded-full border border-black/[0.07] bg-white px-3 py-1.5 font-inter text-[13px] whitespace-nowrap opacity-0 will-change-transform"
        >
          <span data-amount className="font-semibold text-ink" />
          <span data-currency className="text-muted" />
        </div>
      )}
    </>
  );
};
