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

// On touch screens, the pause between one run finishing and the next.
const REPLAY_DELAY_MS = 4000;

/**
 * The illustration waits on its first frame (animations paused via
 * data-play="waiting", see globals.css) until it scrolls into view, then
 * plays. With a mouse, hovering the surrounding card replays it from the
 * start. Touch screens can't hover (and show one card at a time), so there
 * it replays by itself: once every animation in a run has finished, it
 * waits a few seconds and goes again while the card is on screen. With
 * reduced motion it simply shows its finished state.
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
    const canHover = window.matchMedia(
      "(hover: hover) and (pointer: fine)",
    ).matches;
    const card = el.closest("article") ?? el;
    let frame = 0;
    let timer = 0;
    let visible = false;
    let started = false;
    // A replay came due while the card was off screen.
    let due = false;
    // Bumped on every run, so callbacks from an earlier run give up.
    let generation = 0;

    // Touch: once this run's animations have all finished, wait, then go
    // again (now, or as soon as the card is back on screen).
    const loop = (id: number) => {
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(async () => {
          await Promise.allSettled(
            el.getAnimations({ subtree: true }).map((a) => a.finished),
          );
          if (id !== generation) return;
          timer = window.setTimeout(() => {
            if (id !== generation) return;
            if (visible) replay();
            else due = true;
          }, REPLAY_DELAY_MS);
        });
      });
    };

    const start = () => {
      started = true;
      generation += 1;
      setPlay("true");
      setRun((n) => n + 1);
      if (!canHover) loop(generation);
    };

    const replay = () => {
      generation += 1;
      window.clearTimeout(timer);
      if (canHover) observer.disconnect();
      // Drop the animations for a frame so the browser restarts them.
      setPlay("false");
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(start);
      });
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (!visible) return;
        if (!started) start();
        else if (due) {
          due = false;
          replay();
        }
        // With a mouse it plays once on view; hovering takes it from there.
        if (canHover) observer.disconnect();
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    if (canHover) card.addEventListener("pointerenter", replay);

    return () => {
      observer.disconnect();
      card.removeEventListener("pointerenter", replay);
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      generation += 1;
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
