import { describe, expect, it } from "vitest";
import { inbox, mayMail } from "./account-guard";

describe("inbox", () => {
  it("counts a plus-address as the same inbox", () => {
    expect(inbox("victim+7@x.test")).toBe("victim@x.test");
    expect(inbox("victim@x.test")).toBe("victim@x.test");
  });
});

describe("mayMail", () => {
  it("stops the fourth mail to one inbox in an hour, however it is written, and lets a neighbour through", () => {
    const request = new Request("http://x.test");
    const results = [1, 2, 3, 4].map((n) => mayMail(request, `bomb+${n}@x.test`));
    expect(results).toEqual([true, true, true, false]);
    expect(mayMail(request, "someone-else@x.test")).toBe(true);
  });
});
