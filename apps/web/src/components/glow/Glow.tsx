"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { grainSettings } from "./settings";
import "./glow.css";

// Its own chunk, fetched only when a glow comes near the screen.
const Grainient = dynamic(() => import("./Grainient.jsx"), { ssr: false });

/**
 * The dark grain background. The CSS gradient under it is what shows before the script arrives and
 * where WebGL2 is missing. The canvas exists only while near the screen, which frees its context.
 */
export function Glow({ live = false, className = "" }: { live?: boolean; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => setNear(entries.some((entry) => entry.isIntersecting)),
      { rootMargin: "200px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`glow ${className}`.trim()} aria-hidden="true">
      {near && <Grainient {...grainSettings(live)} />}
    </div>
  );
}
