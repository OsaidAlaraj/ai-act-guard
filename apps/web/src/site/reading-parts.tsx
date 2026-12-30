"use client";
// The list of sections beside a long page. It marks the one being read.
import { useEffect, useState } from "react";

export function ProseNav({ sections }: { sections: readonly { heading: string; id: string }[] }) {
  const [here, setHere] = useState(sections[0]!.id);
  // The last section whose heading has passed the upper third, or the last of all at the end of the page.
  useEffect(() => {
    const read = () => {
      const all = sections.map((s) => s.id),
        end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      setHere(
        end && scrollY > 0
          ? all.at(-1)!
          : (all
              .filter(
                (id) =>
                  (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <
                  innerHeight / 3,
              )
              .at(-1) ?? all[0]!),
      );
    };
    read();
    addEventListener("scroll", read, { passive: true });
    return () => removeEventListener("scroll", read);
  }, [sections]);
  return (
    <nav aria-label="On this page">
      <h2>On this page</h2>
      <ol>
        {sections.map((s) => (
          <li key={s.id}>
            <a href={`#${s.id}`} aria-current={here === s.id ? "true" : undefined}>
              {s.heading}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
