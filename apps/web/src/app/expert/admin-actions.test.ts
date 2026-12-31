import { openLocalDb, siteStore } from "@aag/db";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TERMS_DEFAULTS } from "../../site/defaults";
import { invitePerson, resetPage, savePage, undoPublish, uploadImage } from "./admin-actions";

const session = vi.hoisted(() => ({
  admin: undefined as { email: string; role: "admin" } | undefined,
  db: undefined as unknown,
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("../../server/expert", () => ({
  currentAdmin: async () => session.admin,
  database: async () => session.db,
  expertSettings: () => undefined,
}));

const png = () => {
  const form = new FormData();
  const bytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  form.set("file", new File([bytes], "a.png", { type: "image/png" }));
  return form;
};

describe("public page edit history", () => {
  beforeEach(async () => {
    session.db = await openLocalDb();
    session.admin = { email: "boss@example.test", role: "admin" };
    // A fresh database takes more than the default ten seconds on a busy machine.
  }, 60_000);
  const history = async () =>
    (await siteStore(session.db as never).edits(100)).map((e) => [
      e.page,
      e.action,
      e.author,
      e.detail,
    ]);

  it("records who published, undid, reset and uploaded, newest first", async () => {
    const changed = { ...TERMS_DEFAULTS, title: "Terms", intro: "New words." };
    expect(await savePage("terms", changed)).toEqual({ saved: true });
    expect(await undoPublish("terms")).toEqual({ saved: true });
    expect(await resetPage("terms")).toEqual({ saved: true });
    const { src } = await uploadImage(png());
    // The same picture again changes nothing, so nothing is recorded.
    await uploadImage(png());
    expect(await history()).toEqual([
      ["", "picture uploaded", "boss@example.test", src!.slice(7)],
      ["terms", "reset", "boss@example.test", ""],
      ["terms", "undone", "boss@example.test", "title, intro"],
      ["terms", "published", "boss@example.test", "title, intro"],
    ]);
    const [newest] = await siteStore(session.db as never).edits(1);
    expect(newest!.createdAt).toBeInstanceOf(Date);
  });

  it("records nothing for a refused change, and nothing for anyone but an admin", async () => {
    expect((await savePage("terms", { title: 1 })).problem).toBeDefined();
    session.admin = undefined;
    await expect(savePage("terms", TERMS_DEFAULTS)).rejects.toThrow();
    await expect(resetPage("terms")).rejects.toThrow();
    await expect(undoPublish("terms")).rejects.toThrow();
    await expect(uploadImage(png())).rejects.toThrow();
    expect(await history()).toEqual([]);
  });
});

describe("inviting a person", () => {
  it("is for admins only: nobody else can issue a code or send the mail", async () => {
    session.db = await openLocalDb();
    session.admin = undefined;
    const form = new FormData();
    form.set("email", "someone@example.test");
    form.set("role", "admin");
    await expect(invitePerson({}, form)).rejects.toThrow("Not signed in as an admin");
    const { staffStore } = await import("@aag/db");
    expect(await staffStore(session.db as never).get("someone@example.test")).toBeUndefined();
  }, 60_000);
});

describe("a new line typed in the editor", () => {
  it("survives save, publish and the public overlay, and the page style shows it as a line break", async () => {
    session.db = await openLocalDb();
    session.admin = { email: "boss@example.test", role: "admin" };
    const { HOME_DEFAULTS } = await import("../../site/defaults");
    const { overlay } = await import("../../site/doc");
    const doc = structuredClone(HOME_DEFAULTS);
    doc.hero.title = "First line\nSecond line";
    expect(await savePage("home", doc)).toEqual({ saved: true });
    const saved = await siteStore(session.db as never).page("home");
    const shown = overlay(HOME_DEFAULTS, saved?.doc);
    expect(shown.hero.title.split("\n")).toEqual(["First line", "Second line"]);
    // Plain text, never HTML: the page style keeps the break, and a tag stays a tag.
    const { readFileSync } = await import("node:fs");
    const css = readFileSync(new URL("../bl-base.css", import.meta.url), "utf8");
    expect(css).toMatch(/:is\(p, h1[^)]*\)\s*\{\s*white-space: pre-line;/);
  }, 60_000);
});
