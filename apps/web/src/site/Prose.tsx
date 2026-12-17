import type { ReactNode } from "react";

/** Plain text with blank lines between paragraphs and "- " lines as a list. Never HTML. */
export function Prose({ text }: { text: string }) {
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length === 0) return;
    blocks.push(
      <ul key={`l${blocks.length}`}>
        {list.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>,
    );
    list = [];
  };
  for (const paragraph of text.split(/\n{2,}/)) {
    for (const line of paragraph.split("\n")) {
      if (line.startsWith("- ")) list.push(line.slice(2));
      else if (line.trim()) {
        flush();
        blocks.push(<p key={`p${blocks.length}`}>{line}</p>);
      }
    }
    flush();
  }
  return <>{blocks}</>;
}
