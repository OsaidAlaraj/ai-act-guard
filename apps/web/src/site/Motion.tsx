"use client";

import { useEffect, useRef, useState } from "react";

/** A number that counts up the first time it is seen. It is printed in full before any script. */
export function Counter({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        const from = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - from) / 900);
          element.textContent = String(Math.round(value * (1 - (1 - t) ** 3)));
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 1 },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      element.textContent = String(value);
    };
  }, [value]);

  return <span ref={ref}>{value}</span>;
}

/** A row of words that drifts to the left, with a way to stop it. */
export function Marquee({ label, items }: { label: string; items: readonly string[] }) {
  const [paused, setPaused] = useState(false);
  const row = (hidden: boolean) => (
    <ul aria-label={hidden ? undefined : label} aria-hidden={hidden || undefined}>
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
  return (
    <div className="kh-strip" data-paused={paused ? "true" : undefined}>
      <div className="kh-strip-window">
        <div className="kh-strip-track">
          {row(false)}
          {row(true)}
        </div>
      </div>
      <button type="button" className="kh-pause" onClick={() => setPaused(!paused)}>
        {paused ? "Play" : "Pause"}
      </button>
    </div>
  );
}
