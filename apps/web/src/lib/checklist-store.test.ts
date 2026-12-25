import { describe, expect, it } from "vitest";
import { createBrowserChecklistStore } from "./checklist-store";

/** The part of sessionStorage the adapter uses. */
function fakeStorage(initial: Record<string, string> = {}, broken = false) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k: string) => {
      if (broken) throw new Error("blocked");
      return data.get(k) ?? null;
    },
    setItem: (k: string, v: string) => {
      if (broken) throw new Error("blocked");
      data.set(k, v);
    },
  };
}

describe("the browser-session checklist store", () => {
  it("keeps answers across a reload of the page (a new store on the same storage)", async () => {
    const storage = fakeStorage();
    await createBrowserChecklistStore(storage).save("check-1", { "Art9:1": "partial" });
    expect(await createBrowserChecklistStore(storage).load("check-1")).toEqual({
      "Art9:1": "partial",
    });
    expect(await createBrowserChecklistStore(storage).load("check-2")).toEqual({});
  });

  it("drops what it cannot trust: bad JSON, unknown items, unknown answers", async () => {
    const storage = fakeStorage({
      "aag-checklist:a": "{not json",
      "aag-checklist:b": JSON.stringify({ "Art9:1": "maybe", "nope:1": "full", "Art9:2": "none" }),
    });
    const store = createBrowserChecklistStore(storage);
    expect(await store.load("a")).toEqual({});
    expect(await store.load("b")).toEqual({ "Art9:2": "none" });
  });

  it("still works for the page when storage is blocked", async () => {
    const store = createBrowserChecklistStore(fakeStorage({}, true));
    // The write fails out loud, and the page still holds the answer until it reloads.
    await expect(store.save("a", { "Art9:1": "full" })).rejects.toThrow();
    expect(await store.load("a")).toEqual({ "Art9:1": "full" });
    // A later write that works is saved again: nothing stays stuck as unsaved.
    const ok = fakeStorage();
    await createBrowserChecklistStore(ok).save("a", { "Art9:1": "none" });
    expect(await createBrowserChecklistStore(ok).load("a")).toEqual({ "Art9:1": "none" });
  });
});
