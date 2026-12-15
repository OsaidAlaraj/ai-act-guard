import { describe, expect, it } from "vitest";
import { callerKey, createLimiter } from "./limit";

describe("createLimiter", () => {
  it("allows up to the limit per key, then again once the window has passed", () => {
    let time = 0;
    const allow = createLimiter(2, 100, () => time);
    expect([allow("a"), allow("a"), allow("a"), allow("b")]).toEqual([true, true, false, true]);
    time = 101;
    expect(allow("a")).toBe(true);
  });
});

describe("callerKey", () => {
  const request = new Request("http://x", { headers: { "x-real-ip": "10.0.0.1, 10.0.0.2" } });

  it("reads only the header the host is said to overwrite", () => {
    expect(callerKey(request, "x-real-ip")).toBe("10.0.0.2"); // the last entry is the one the proxy added
    expect(callerKey(request, undefined)).toBe("everyone");
    expect(callerKey(request, "x-forwarded-for")).toBe("everyone");
  });
});
