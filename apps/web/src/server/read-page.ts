// One reading of a product page or description: fetch, ask the model, filter. No state beyond
// the call budget; nothing typed or fetched is stored.
import {
  findBannedWording,
  readFacts,
  type Hint,
  type ModelPort,
  type ModelRequest,
} from "@aag/engine";
import type { FetchFailure, FetchedPage } from "./fetch-page";
import { readDocument, type DocumentFailure } from "./read-document";

export type ReadResult =
  | {
      readonly status: "ok";
      readonly hints: readonly Hint[];
      readonly disagreed: readonly string[];
      readonly steered?: true | undefined;
      readonly model: string;
    }
  | { readonly status: "unreadable"; readonly reason: FetchFailure }
  | { readonly status: "bad-file"; readonly reason: DocumentFailure }
  | { readonly status: "unavailable" | "capped" | "busy" | "failed" };

export interface ReadInput {
  readonly url?: string | undefined;
  readonly description?: string | undefined;
  /** A PDF or Word file, as base64. */
  readonly file?: string | undefined;
}

export interface ReadDeps {
  readonly model?: ModelPort | undefined;
  readonly fetch: (url: string) => Promise<FetchedPage>;
  readonly signal?: AbortSignal;
}

class CallCapError extends Error {}

const DEFAULT_CALL_CAP = 60;

/** A setting that is not a whole number allows no calls, never unlimited ones. */
export function callCap(setting: string | undefined): number {
  if (setting === undefined) return DEFAULT_CALL_CAP;
  return /^\d+$/.test(setting) && Number.isSafeInteger(Number(setting)) ? Number(setting) : 0;
}

/** Reads a request body, stopping as soon as it passes the limit. */
export async function readLimited(request: Request, limit: number): Promise<string | undefined> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of request.body ?? []) {
    size += chunk.byteLength;
    if (size > limit) return undefined;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

/** Refuses model calls past the cap, for as long as the server runs. */
export function createCallBudget(model: ModelPort, cap: number): ModelPort {
  let used = 0;
  return {
    async complete(request: ModelRequest) {
      if (used >= cap) throw new CallCapError(`Model call cap of ${cap} reached`);
      used += 1;
      return model.complete(request);
    },
  };
}

export async function readPage(input: ReadInput, deps: ReadDeps): Promise<ReadResult> {
  if (!deps.model) return { status: "unavailable" };
  let text = input.description ?? "";
  if (input.file) {
    const document = await readDocument(
      Buffer.from(input.file, "base64"),
      deps.signal as AbortSignal | undefined,
    );
    if (!document.ok) return { status: "bad-file", reason: document.reason };
    text = [text, document.text].filter(Boolean).join("\n");
  }
  if (input.url) {
    const page = await deps.fetch(input.url);
    if (!page.ok) return { status: "unreadable", reason: page.reason };
    // What the person wrote comes first, so the length limit never cuts it off.
    text = [text, page.title, page.text].filter(Boolean).join("\n");
  }
  try {
    const read = await readFacts(deps.model, text, deps.signal);
    const hints = read.hints.filter(
      (hint) => findBannedWording(hint.quote.replace(/\s+/g, " ")).length === 0,
    );
    return {
      status: "ok",
      hints,
      disagreed: read.disagreed,
      steered: read.steered,
      model: read.model,
    };
  } catch (error) {
    return { status: error instanceof CallCapError ? "capped" : "failed" };
  }
}
