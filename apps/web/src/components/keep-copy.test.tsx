// The copy for the experts is on unless the person turns it off (owner, 2026-12-29).
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { keepsCopy, newCheck, setKeepCopy } from "../lib/check-id";
import { Review } from "./CheckFlow";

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
      <Review
        flow={{ order: [], answers: {} } as never}
        onChange={nothing}
        onConfirm={nothing}
        onBack={nothing}
      />,
    );
    expect(markup).toMatch(
      /<input[^>]*type="checkbox"[^>]*checked=""|<input[^>]*checked=""[^>]*type="checkbox"/,
    );
    expect(markup).toContain("Let our experts keep a copy of this result");
  });
});
