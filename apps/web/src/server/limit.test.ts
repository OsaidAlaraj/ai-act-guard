import { afterEach, describe, expect, it, vi } from "vitest";
import { callerKey, createLimiter, signInKey, warnIfSharedLimit } from "./limit";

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

describe("sign-in attempts (G2)", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("counts failures per email and caller, so a stranger cannot lock an expert out", () => {
    vi.stubEnv("AAG_TRUSTED_IP_HEADER", "x-real-ip");
    const from = (ip: string) => new Request("http://x", { headers: { "x-real-ip": ip } });
    expect(signInKey("a@example.test", from("10.0.0.1"))).not.toBe(
      signInKey("a@example.test", from("10.0.0.2")),
    );
    expect(signInKey("a@example.test", from("10.0.0.1"))).not.toBe(
      signInKey("b@example.test", from("10.0.0.1")),
    );
  });

  it("warns loudly on a production start without the address header, and not otherwise", () => {
    const warn = vi.fn();
    warnIfSharedLimit({ NODE_ENV: "production" }, warn);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("AAG_TRUSTED_IP_HEADER"));
    warn.mockClear();
    warnIfSharedLimit({ NODE_ENV: "production", AAG_TRUSTED_IP_HEADER: "x-real-ip" }, warn);
    warnIfSharedLimit({ NODE_ENV: "development" }, warn);
    expect(warn).not.toHaveBeenCalled();
  });
});
