"use client";

import { useEffect } from "react";

const TARGETS = ".site-sec > *, .site-facts li, .site-path";

/**
 * Sections rise into place as they scroll into view. The elements are hidden only after this
 * runs, so with no script, or for a visitor who asks for less motion, everything stays visible.
 */
export function Reveal() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("rv-in");
          seen.unobserve(e.target);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    document.querySelectorAll<HTMLElement>(TARGETS).forEach((el, i) => {
      el.classList.add("rv");
      el.style.setProperty("--d", `${(i % 4) * 0.08}s`);
      seen.observe(el);
    });
    return () => seen.disconnect();
  }, []);
  return null;
}
