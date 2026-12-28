// The copy for the experts is on unless the person turns it off (owner, 2026-12-29).
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { keepsCopy, newCheck, setKeepCopy } from "../lib/check-id";
import { CheckPanel } from "./CheckPanel";

const nothing = () => undefined;

describe("the experts' copy of a result", () => {
  // No sessionStorage here, so this also covers a browser that blocks storage.
  it("is on by default, stays off once turned off, and is on again for a new check", () => {
    expect(keepsCopy()).toBe(true);
    setKeepCopy(false);
    expect(keepsCopy()).toBe(false);
    newCheck();
    expect(keepsCopy()).toBe(true);
  });

  it("is offered, ticked, before the result is shown", () => {
    const markup = renderToStaticMarkup(
      <CheckPanel flow={{ order: [] } as never} onChange={nothing} onConfirm={nothing} />,
    );
    expect(markup).toMatch(/<input type="checkbox"[^>]*checked=""/);
    expect(markup).toContain("Let our experts keep a copy of this result");
  });
});
