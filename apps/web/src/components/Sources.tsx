import { provision } from "../lib/flow";
import { sourceLabel } from "../lib/source-label";

/** The provisions a reasoning rests on, each with whether it binds or only guides. */
export function Sources({ ids, label = "Sources" }: { ids: readonly string[]; label?: string }) {
  return (
    <p className="source-chips">
      <span>{label}</span>
      {ids.map((id) => (
        <a key={id} href={provision(id)?.sourceUrl} target="_blank" rel="noreferrer">
          {sourceLabel(provision(id)?.title ?? id)}
          <small data-binding={provision(id)?.binding || undefined}>
            {provision(id)?.binding ? "binding" : "guidance"}
          </small>
        </a>
      ))}
    </p>
  );
}
