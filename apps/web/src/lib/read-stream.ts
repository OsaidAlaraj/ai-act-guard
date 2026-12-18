// Reads the server's progress lines while a page is being read. Everything here came over the
// network, so each line is checked before it is used and shown only as text.
import type { Progress } from "../server/read-page";

const PATH = /^[\w\-./~%]{1,80}$/;

/** A line of progress the screen may show, or undefined for anything else. */
export function asStep(line: unknown): Progress | undefined {
  if (typeof line !== "object" || line === null) return undefined;
  const { step, path, paths } = line as Record<string, unknown>;
  if (step === "checking") return { step };
  if ((step === "opened" || step === "read") && typeof path === "string" && PATH.test(path)) {
    return { step, path };
  }
  if (step === "chose" && Array.isArray(paths) && paths.length <= 6) {
    const clean = paths.filter((p): p is string => typeof p === "string" && PATH.test(p));
    return { step, paths: clean };
  }
  return undefined;
}

export interface StepRow {
  readonly key: string;
  readonly state: "done" | "now";
  readonly text: string;
}

const pageName = (path: string) => (path === "/" ? "the front page" : path);

/** The lines to show for what has happened so far; only finished work is marked done. */
export function stepRows(steps: readonly Progress[], host: string | undefined): StepRow[] {
  const rows: StepRow[] = [];
  const chosen: string[] = [];
  const read = new Set<string>();
  let checking = false;
  for (const s of steps) {
    if (s.step === "opened") {
      rows.push({ key: `o${s.path}`, state: "done", text: `Opened ${pageName(s.path)}` });
    } else if (s.step === "chose") {
      chosen.push(...s.paths);
      const n = s.paths.length;
      const text =
        n === 0
          ? "Found no other pages worth reading"
          : `Chose ${n} more ${n === 1 ? "page" : "pages"} that describe the product`;
      rows.push({ key: "chose", state: "done", text });
    } else if (s.step === "read") {
      read.add(s.path);
      rows.push({ key: `r${s.path}`, state: "done", text: `Read ${s.path}` });
    } else {
      checking = true;
    }
  }
  if (checking) {
    rows.push({ key: "check", state: "now", text: "Checking the answers three times" });
  } else if (!steps.length) {
    rows.push({ key: "open", state: "now", text: `Opening ${host ?? "what you added"}…` });
  } else {
    for (const path of chosen.filter((p) => !read.has(p))) {
      rows.push({ key: `p${path}`, state: "now", text: `Reading ${path}…` });
    }
  }
  return rows;
}

/**
 * The reading's final reply. A streamed reading reports each step on the way; a plain JSON reply
 * (an error before the reading began) comes back as it is.
 */
export async function readReply(
  response: Response,
  onStep: (step: Progress) => void,
): Promise<unknown> {
  if (!response.headers.get("content-type")?.includes("application/x-ndjson")) {
    return response.json();
  }
  const reader = response.body?.getReader();
  if (!reader) return undefined;
  const decoder = new TextDecoder();
  let rest = "";
  let reply: unknown;
  const take = (text: string) => {
    for (const raw of text.split("\n")) {
      if (!raw.trim()) continue;
      try {
        const line: unknown = JSON.parse(raw);
        if (typeof line === "object" && line !== null && "done" in line) {
          reply = (line as { done: unknown }).done;
        } else {
          const step = asStep(line);
          if (step) onStep(step);
        }
      } catch {
        // A broken line is skipped; the last line decides the result.
      }
    }
  };
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    rest += decoder.decode(value, { stream: true });
    const cut = rest.lastIndexOf("\n");
    if (cut >= 0) {
      take(rest.slice(0, cut));
      rest = rest.slice(cut + 1);
    }
  }
  take(rest);
  return reply;
}
