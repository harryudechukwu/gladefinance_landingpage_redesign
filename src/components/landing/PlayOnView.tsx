"use client";

import {
  createContext,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

/**
 * How many times the surrounding illustration has started playing, and
 * whether it is still waiting to scroll into view.
 */
export const PlayContext = createContext({ run: 0, waiting: false });

/**
 * The illustration waits on its first frame (animations paused via
 * data-play="waiting", see globals.css) until it scrolls into view, then
 * plays once. Hovering (or tapping) the surrounding card replays it from the
 * start. With reduced motion it simply shows its finished state.
 */
export const PlayOnView = ({
  className,
  children,
}: {
  className: string;
  children: ReactNode;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [play, setPlay] = useState<"waiting" | "true" | "false">("waiting");
  const [run, setRun] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPlay("false");
      return;
    }
    const card = el.closest("article") ?? el;
    let frame = 0;
    const start = () => {
      setPlay("true");
      setRun((n) => n + 1);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        start();
      },
      { threshold: 0.4 },
    );
    const replay = () => {
      observer.disconnect();
      // Drop the animations for a frame so the browser restarts them.
      setPlay("false");
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(start);
      });
    };
    observer.observe(el);
    card.addEventListener("pointerenter", replay);
    return () => {
      observer.disconnect();
      card.removeEventListener("pointerenter", replay);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <PlayContext value={{ run, waiting: play === "waiting" }}>
      <div ref={ref} aria-hidden="true" data-play={play} className={className}>
        {children}
      </div>
    </PlayContext>
  );
};
