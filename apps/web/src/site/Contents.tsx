"use client";
import { useEffect, useState } from "react";

/** The list of parts of a long page. It marks the part being read: the last one whose heading has
 * passed the upper third of the window, or the last of all at the end of the page. */
export function Contents({ parts }: { parts: readonly { id: string; heading: string }[] }) {
  const [here, setHere] = useState(parts[0]?.id);
  useEffect(() => {
    const read = () => {
      const ids = parts.map((p) => p.id);
      const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      const passed = ids.filter(
        (id) =>
          (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < innerHeight / 3,
      );
      setHere(end && scrollY > 0 ? ids.at(-1) : (passed.at(-1) ?? ids[0]));
    };
    read();
    addEventListener("scroll", read, { passive: true });
    return () => removeEventListener("scroll", read);
  }, [parts]);
  return (
    <nav aria-label="On this page">
      <h2>On this page</h2>
      <ol>
        {parts.map((p) => (
          <li key={p.id}>
            <a href={`#${p.id}`} aria-current={here === p.id ? "true" : undefined}>
              {p.heading}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
