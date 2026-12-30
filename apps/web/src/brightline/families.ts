// The 47 rules in seven families, so a long list opens a few at a time.
import { ruleTitle } from "../lib/flow";

/** By their place in the engine's list. */
export const FAMILIES: readonly (readonly [string, readonly number[]])[] = [
  ["Banned uses", [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]],
  ["Your role and the risk", [10, 11, 12]],
  ["Telling people about AI", [13, 14, 15, 16, 17]],
  ["Using the tool", [18, 38, 39, 40, 41]],
  ["Building the tool", [19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 36, 37, 46]],
  ["General-purpose models", [34, 35, 45]],
  ["Importing and passing on", [42, 43, 44]],
];
export const shortTitle = (id: Parameters<typeof ruleTitle>[0]) =>
  ruleTitle(id).replace(/^Possible banned practice: ./, (x) => x.at(-1)!.toUpperCase());
