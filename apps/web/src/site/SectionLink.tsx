"use client";

import type { ReactNode } from "react";

/**
 * A link to a section of the page it is on. It replaces the history entry instead of adding one,
 * so one press of Back leaves the page however many sections were visited.
 */
export function SectionLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string | undefined;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      className={className}
      onClick={(event) => {
        // A new tab or window keeps the browser's own behaviour.
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        window.location.replace(href);
        // A part shorter than the screen is shown in the middle of it, a taller one from its top.
        const part = document.getElementById(href.slice(href.indexOf("#") + 1));
        if (!part) return;
        const fits = part.offsetHeight < window.innerHeight - 69;
        requestAnimationFrame(() => part.scrollIntoView({ block: fits ? "center" : "start" }));
      }}
    >
      {children}
    </a>
  );
}
