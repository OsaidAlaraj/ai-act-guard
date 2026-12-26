import { describe, expect, it } from "vitest";
import { openLocalDb } from "./local";
import { INVITE_DAYS, messageStore, siteStore, staffStore } from "./site";

describe("staffStore", () => {
  it("accepts the code issued for that address while it is fresh, and nothing else", async () => {
    const staff = staffStore(await openLocalDb());
    const now = new Date("2026-12-15T10:00:00Z");
    const code = await staff.add("Lawyer@Example.test", "expert", "boss@example.test", now);
    expect(await staff.accepts("lawyer@example.test", code, now)).toBe(true);
    // Wrong code, another address, and a code that ran out.
    expect(await staff.accepts("lawyer@example.test", code + "x", now)).toBe(false);
    expect(await staff.accepts("other@example.test", code, now)).toBe(false);
    const late = new Date(now.getTime() + (INVITE_DAYS * 24 + 1) * 3_600_000);
    expect(await staff.accepts("lawyer@example.test", code, late)).toBe(false);
    expect((await staff.get("LAWYER@example.test"))?.role).toBe("expert");
  });

  it("issues a new code when someone is added again, and the old one stops working", async () => {
    const staff = staffStore(await openLocalDb());
    const first = await staff.add("a@example.test", "expert", "boss@example.test");
    const second = await staff.add("a@example.test", "admin", "boss@example.test");
    expect(await staff.accepts("a@example.test", first)).toBe(false);
    expect(await staff.accepts("a@example.test", second)).toBe(true);
    expect((await staff.get("a@example.test"))?.role).toBe("admin");
    await staff.remove("a@example.test");
    expect(await staff.get("a@example.test")).toBeUndefined();
    expect(await staff.accepts("a@example.test", second)).toBe(false);
  });
});

describe("messageStore", () => {
  it("keeps messages newest first, counts the unread and lets them be filed or removed", async () => {
    const inbox = messageStore(await openLocalDb());
    const note = (n: string) => ({ name: n, email: `${n}@example.test`, kind: "firm", body: n });
    expect(await inbox.add(note("one"))).toBe(true);
    expect(await inbox.add(note("two"))).toBe(true);
    const rows = await inbox.list();
    expect(rows.map((r) => r.name)).toEqual(["two", "one"]);
    expect(await inbox.unread()).toBe(2);
    await inbox.setStatus(rows[0]!.id, "read");
    expect(await inbox.unread()).toBe(1);
    await inbox.remove(rows[1]!.id);
    expect((await inbox.list()).map((r) => r.name)).toEqual(["two"]);
  });
});

describe("siteStore", () => {
  it("keeps the saved page, replaces it on a second save, and drops it on reset", async () => {
    const site = siteStore(await openLocalDb());
    expect(await site.page("home")).toBeUndefined();
    await site.savePage("home", { a: 1 }, "boss@example.test");
    await site.savePage("home", { a: 2 }, "boss@example.test");
    expect((await site.page("home"))?.doc).toEqual({ a: 2 });
    await site.resetPage("home", "admin@example.test");
    expect(await site.page("home")).toBeUndefined();
  });

  it("stores a picture once, by its bytes, and hands the same bytes back", async () => {
    const site = siteStore(await openLocalDb());
    const bytes = Buffer.from([137, 80, 78, 71, 1, 2, 3]);
    const id = await site.addImage("image/png", bytes, "boss@example.test");
    expect(id).toMatch(/^[0-9a-f]{16}$/);
    expect(await site.addImage("image/png", bytes, "boss@example.test")).toBe(id);
    expect(await site.imageIds()).toEqual([id]);
    const held = await site.image(id!);
    expect(Buffer.from(held!.data, "base64").equals(bytes)).toBe(true);
    expect(held!.mime).toBe("image/png");
  });
});
