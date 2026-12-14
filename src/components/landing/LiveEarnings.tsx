"use client";

import { useContext, useEffect, useState } from "react";
import { PlayContext } from "./PlayOnView";

const DURATION_MS = 1400;

/**
 * A dollar amount. It shows zero while the surrounding illustration waits to
 * play, counts up to `to` each time it plays (see PlayOnView), then rests there.
 */
export const LiveEarnings = ({
  to,
  className = "",
}: {
  to: number;
  className?: string;
}) => {
  const { run, waiting } = useContext(PlayContext);
  const [value, setValue] = useState(to);

  useEffect(() => {
    if (!run) return;
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION_MS);
      setValue(to * (1 - (1 - t) ** 3));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    setValue(0);
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [run, to]);

  return (
    <p className={`tabular-nums ${className}`}>
      +${(waiting ? 0 : value).toFixed(2)}
    </p>
  );
};
