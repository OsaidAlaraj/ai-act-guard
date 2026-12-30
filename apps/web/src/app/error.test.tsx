// The error page cannot be driven in the browser (no page fails on demand), so it is rendered here
// for both of its places: the public site and the expert area.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const path = vi.hoisted(() => ({ now: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => path.now }));

import PageError from "./error";

const render = (at: string) => {
  path.now = at;
  return renderToStaticMarkup(<PageError error={new Error("x")} reset={() => undefined} />);
};

describe("the page that did not load", () => {
  it("says so in an alert, offers another try and the front page, and shows 500", () => {
    const html = render("/privacy");
    expect(html).toContain('role="alert"');
    expect(html).toContain("This page did not load");
    expect(html).toContain("Try again");
    expect(html).toContain('href="/"');
    expect(html).toContain("500");
    expect(html).not.toContain("Your work in other pages is safe");
  });

  it("in the expert area promises the work is safe and goes back to the overview", () => {
    const html = render("/expert/cases");
    expect(html).toContain("Your work in other pages is safe");
    expect(html).toContain('href="/expert"');
    expect(html).toContain("Go to the overview");
  });
});
