import { describe, expect, it } from "vitest";
import { HELP_COPY, HELP_PRIVACY } from "../lib/help";
import * as defaults from "./defaults";

// Notes to ourselves (draft, lawyer review, bracketed gaps) live in tickets, never on the site.
const NOTE = /\bdraft\b|for lawyer review|by a lawyer|lawyer (must|will)|\[[^\]"]*[a-z][^\]"]*\]/gi;

describe("public text", () => {
  it.each(Object.entries({ ...defaults, HELP_COPY, HELP_PRIVACY }))(
    "%s carries no note to ourselves",
    (_name, value) => {
      expect(JSON.stringify(value)?.match(NOTE) ?? []).toEqual([]);
    },
  );
});
