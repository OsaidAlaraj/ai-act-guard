import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { customerStore } from "./customers";
import {
  HELP_LIMITS,
  HELP_STATUSES,
  helpStore,
  type HelpStatus,
  type NewHelpCase,
  type NewHelpFile,
} from "./help";
import { openLocalDb } from "./local";

const DAY = 86_400_000;
const EXPERT = "lawyer@example.test";
const help = (id: string): NewHelpCase => ({
  id,
  reportId: "r1",
  company: "Northstar Support Ltd",
  tool: "Support Assistant",
  documentType: "Write the AI notice",
  note: "We need it by March.",
  input: '{"answers":{}}',
});
const file = (name = "notice.pdf", size = 20): NewHelpFile => ({
  name,
  kind: "pdf",
  data: Buffer.alloc(size, 1),
});
const keys = (value: object) => Object.keys(value).sort();

async function setup(limits = HELP_LIMITS) {
  const db = await openLocalDb();
  const customers = customerStore(db);
  const ada = (await customers.upsert("c1", "ada@example.test"))!;
  const bob = (await customers.upsert("c2", "bob@example.test"))!;
  return { db, customers, store: helpStore(db, limits), ada, bob };
}
const walk = async (store: ReturnType<typeof helpStore>, id: string, at = new Date()) => {
  for (const next of HELP_STATUSES.slice(1)) await store.setStatus(id, next, EXPERT, at);
};

describe("a help case belongs to the customer who opened it", () => {
  it("is visible to its owner and to experts, and to nobody else", async () => {
    const { store, ada, bob } = await setup();
    expect(await store.open(ada.id, help("h1"))).toBe("opened");
    expect((await store.forCustomer(ada.id)).map((c) => [c.id, c.status])).toEqual([["h1", "new"]]);
    expect((await store.getForCustomer(ada.id, "h1"))?.company).toBe("Northstar Support Ltd");
    expect((await store.listForExperts()).map((c) => c.id)).toEqual(["h1"]);
    // An expert sees the case, never who owns it.
    expect(Object.keys((await store.listForExperts())[0]!)).not.toContain("customerId");
    expect(JSON.stringify(await store.listForExperts())).not.toContain("ada@example.test");
    // The neighbours that must not see it.
    expect(await store.forCustomer(bob.id)).toEqual([]);
    expect(await store.getForCustomer(bob.id, "h1")).toBeUndefined();
    expect(await store.messagesForCustomer(bob.id, "h1")).toBeUndefined();
    expect(await store.addMessageAsCustomer(bob.id, "h1", "hello")).toBe("not-found");
    expect(await store.addFileAsCustomer(bob.id, "h1", file())).toBe("not-found");
    expect(await store.withdraw(bob.id, "h1")).toBe(false);
  });

  it("keeps every file of it away from another customer, listed or by id", async () => {
    const { store, ada, bob } = await setup();
    await store.open(ada.id, help("h1"));
    await store.open(bob.id, help("h2"));
    await store.addFileAsCustomer(ada.id, "h1", file("secret.pdf"));
    const [mine] = await store.filesForCustomer(ada.id, "h1");
    expect(mine?.name).toBe("secret.pdf");
    // Bob, with Ada's real file id, on Ada's case and on his own.
    expect(await store.filesForCustomer(bob.id, "h1")).toEqual([]);
    expect(await store.fileForCustomer(bob.id, "h1", mine!.id)).toBeUndefined();
    expect(await store.fileForCustomer(bob.id, "h2", mine!.id)).toBeUndefined();
    expect(await store.deleteFileAsCustomer(bob.id, "h1", mine!.id)).toBe(false);
    expect(await store.filesForCustomer(ada.id, "h1")).toHaveLength(1);
  });

  it("never shows a customer who the expert is, or shows an expert who the customer is", async () => {
    const { store, ada } = await setup();
    await store.open(ada.id, help("h1"));
    await store.setStatus("h1", "accepted", EXPERT);
    await store.addMessageAsExpert("h1", EXPERT, "Hello");
    await store.addFileAsExpert("h1", EXPERT, file("reply.pdf"));
    await store.claimNotice("h1");
    const mine = await store.getForCustomer(ada.id, "h1");
    expect(keys(mine!)).toEqual(
      [
        "company",
        "createdAt",
        "deliveredAt",
        "documentType",
        "filesRemovedAt",
        "id",
        "note",
        "reportId",
        "status",
        "tool",
        "updatedAt",
      ].sort(),
    );
    expect(keys((await store.messagesForCustomer(ada.id, "h1"))![0]!)).toEqual(
      ["author", "body", "createdAt", "id"].sort(),
    );
    expect(keys((await store.filesForCustomer(ada.id, "h1"))[0]!)).toEqual(
      ["bytes", "createdAt", "id", "kind", "name", "uploadedBy"].sort(),
    );
    expect(JSON.stringify([mine, await store.messagesForCustomer(ada.id, "h1")])).not.toContain(
      EXPERT,
    );
    const theirs = await store.getForExpert("h1");
    expect("customerId" in theirs!).toBe(false);
    expect(JSON.stringify(theirs)).not.toContain("ada@example.test");
    expect(await store.notifyAddress("h1")).toBe("ada@example.test");
  });

  it("holds at most ten unfinished cases, also when they arrive together; delivering frees one", async () => {
    const { store, ada } = await setup();
    const tries = await Promise.all(
      Array.from({ length: HELP_LIMITS.openCases + 2 }, (_, i) =>
        store.open(ada.id, help(`h${i}`)),
      ),
    );
    expect(tries.filter((r) => r === "opened")).toHaveLength(HELP_LIMITS.openCases);
    expect(tries.filter((r) => r === "too-many")).toHaveLength(2);
    const [first] = await store.forCustomer(ada.id);
    await walk(store, first!.id);
    expect(await store.open(ada.id, help("fits-now"))).toBe("opened");
    expect(await store.open(ada.id, help("one-too-many"))).toBe("too-many");
  });

  it("stops at the site's ceiling of unfinished cases, and a delivered one does not count", async () => {
    const { store, ada, bob } = await setup({ ...HELP_LIMITS, siteOpenCases: 2 });
    expect(await store.open(ada.id, help("a"))).toBe("opened");
    expect(await store.open(bob.id, help("b"))).toBe("opened");
    expect(await store.open(bob.id, help("c"))).toBe("site-full");
    await walk(store, "a");
    expect(await store.open(bob.id, help("c"))).toBe("opened");
  });

  it("lets a customer delete only what they uploaded themselves", async () => {
    const { store, ada } = await setup();
    await store.open(ada.id, help("h1"));
    await store.addFileAsExpert("h1", EXPERT, file("reply.pdf"));
    const [theirs] = await store.filesForCustomer(ada.id, "h1");
    expect(theirs?.uploadedBy).toBe("expert");
    expect(await store.deleteFileAsCustomer(ada.id, "h1", theirs!.id)).toBe(false);
    expect(await store.filesForCustomer(ada.id, "h1")).toHaveLength(1);
  });

  it("is withdrawn by its owner with its messages and files", async () => {
    const { store, ada } = await setup();
    await store.open(ada.id, help("h1"));
    await store.addMessageAsCustomer(ada.id, "h1", "hi");
    await store.addFileAsCustomer(ada.id, "h1", file());
    expect(await store.withdraw(ada.id, "h1")).toBe(true);
    expect(await store.listForExperts()).toEqual([]);
    expect(await store.filesForExpert("h1")).toEqual([]);
    expect(await store.messagesForExpert("h1")).toEqual([]);
  });
});

describe("statuses", () => {
  it("are New, Accepted, In progress, Delivered in that order", () => {
    expect([...HELP_STATUSES]).toEqual(["new", "accepted", "in-progress", "delivered"]);
  });

  it("move one step forward only, and only through the expert call", async () => {
    const { store, ada } = await setup();
    await store.open(ada.id, help("h1"));
    expect(await store.setStatus("h1", "in-progress", EXPERT)).toBe(false);
    expect(await store.setStatus("h1", "delivered", EXPERT)).toBe(false);
    expect(await store.setStatus("h1", "new", EXPERT)).toBe(false);
    const walked: HelpStatus[] = [];
    for (const next of HELP_STATUSES.slice(1)) {
      expect(await store.setStatus("h1", next, EXPERT)).toBe(true);
      walked.push((await store.getForExpert("h1"))!.status as HelpStatus);
    }
    expect(walked).toEqual(HELP_STATUSES.slice(1));
    for (const earlier of HELP_STATUSES.slice(0, -1)) {
      expect(await store.setStatus("h1", earlier, EXPERT)).toBe(false);
    }
    expect(await store.setStatus("no-such-case", "accepted", EXPERT)).toBe(false);
  });

  it("let only one of two experts accept the same case, and remember who", async () => {
    const { store, ada } = await setup();
    await store.open(ada.id, help("h1"));
    const both = await Promise.all([
      store.setStatus("h1", "accepted", "first@example.test"),
      store.setStatus("h1", "accepted", "second@example.test"),
    ]);
    expect(both.filter(Boolean)).toHaveLength(1);
    const winner = (await store.getForExpert("h1"))?.acceptedBy;
    expect(["first@example.test", "second@example.test"]).toContain(winner);
  });
});

describe("messages", () => {
  it("go both ways, in order, and say who wrote them", async () => {
    const { store, ada } = await setup();
    await store.open(ada.id, help("h1"));
    expect(await store.addMessageAsCustomer(ada.id, "h1", "Here is the vendor's page.")).toBe("ok");
    expect(await store.addMessageAsExpert("h1", EXPERT, "Please send the DPA.")).toBe("ok");
    expect((await store.messagesForCustomer(ada.id, "h1"))?.map((m) => [m.author, m.body])).toEqual(
      [
        ["customer", "Here is the vendor's page."],
        ["expert", "Please send the DPA."],
      ],
    );
    expect((await store.messagesForExpert("h1")).map((m) => [m.author, m.authorName])).toEqual([
      ["customer", ""],
      ["expert", EXPERT],
    ]);
  });

  it("refuse an empty or over-long message", async () => {
    const { store, ada } = await setup();
    await store.open(ada.id, help("h1"));
    const long = (n: number) => "x".repeat(HELP_LIMITS.messageChars + n);
    expect(await store.addMessageAsCustomer(ada.id, "h1", "   ")).toBe("invalid");
    expect(await store.addMessageAsCustomer(ada.id, "h1", long(1))).toBe("invalid");
    expect(await store.addMessageAsCustomer(ada.id, "h1", long(0))).toBe("ok");
  });

  it("leave the expert room to answer when the customer has used their share", async () => {
    const { store, ada } = await setup();
    await store.open(ada.id, help("h1"));
    for (let i = 0; i < HELP_LIMITS.customerMessages; i++) {
      expect(await store.addMessageAsCustomer(ada.id, "h1", `m${i}`)).toBe("ok");
    }
    expect(await store.addMessageAsCustomer(ada.id, "h1", "one too many")).toBe("full");
    for (let i = HELP_LIMITS.customerMessages; i < HELP_LIMITS.messages; i++) {
      expect(await store.addMessageAsExpert("h1", EXPERT, `e${i}`)).toBe("ok");
    }
    expect(await store.addMessageAsExpert("h1", EXPERT, "one too many")).toBe("full");
  });
});

describe("attachments", () => {
  it("round-trip their bytes, and a file id works only inside its own case", async () => {
    const { store, ada } = await setup();
    await store.open(ada.id, help("h1"));
    await store.open(ada.id, help("h2"));
    expect(await store.addFileAsCustomer(ada.id, "h1", file("notice.pdf", 50))).toBe("ok");
    const [meta] = await store.filesForCustomer(ada.id, "h1");
    expect(meta).toMatchObject({
      name: "notice.pdf",
      kind: "pdf",
      bytes: 50,
      uploadedBy: "customer",
    });
    expect("data" in meta!).toBe(false);
    expect(
      (await store.fileForCustomer(ada.id, "h1", meta!.id))?.data.equals(Buffer.alloc(50, 1)),
    ).toBe(true);
    expect(await store.fileForCustomer(ada.id, "h2", meta!.id)).toBeUndefined();
    expect((await store.fileForExpert("h1", meta!.id))?.name).toBe("notice.pdf");
    expect(await store.fileForExpert("h2", meta!.id)).toBeUndefined();
  });

  it("stop at the byte total and the count, with room left for the expert's deliverable", async () => {
    const { store, ada } = await setup({ ...HELP_LIMITS, customerBytes: 100, caseBytes: 150 });
    await store.open(ada.id, help("h1"));
    expect(await store.addFileAsCustomer(ada.id, "h1", file("a.pdf", 60))).toBe("ok");
    expect(await store.addFileAsCustomer(ada.id, "h1", file("b.pdf", 41))).toBe("full");
    expect(await store.addFileAsCustomer(ada.id, "h1", file("b.pdf", 40))).toBe("ok");
    // The customer is at their share; the expert still has the rest of the case.
    expect(await store.addFileAsExpert("h1", EXPERT, file("reply.pdf", 50))).toBe("ok");
    expect(await store.addFileAsExpert("h1", EXPERT, file("more.pdf", 1))).toBe("full");
    const counted = await setup({ ...HELP_LIMITS, customerFiles: 1 });
    await counted.store.open(counted.ada.id, help("h1"));
    expect(await counted.store.addFileAsCustomer(counted.ada.id, "h1", file("a.pdf", 1))).toBe(
      "ok",
    );
    expect(await counted.store.addFileAsCustomer(counted.ada.id, "h1", file("b.pdf", 1))).toBe(
      "full",
    );
    expect(await counted.store.addFileAsExpert("h1", EXPERT, file("c.pdf", 1))).toBe("ok");
  });

  it("stop an expert at the case's count of eight files", async () => {
    const { store, ada } = await setup();
    await store.open(ada.id, help("h1"));
    for (let i = 0; i < HELP_LIMITS.caseFiles; i++) {
      expect(await store.addFileAsExpert("h1", EXPERT, file(`e${i}.pdf`))).toBe("ok");
    }
    expect(await store.addFileAsExpert("h1", EXPERT, file("ninth.pdf"))).toBe("full");
    expect(await store.addFileAsCustomer(ada.id, "h1", file("late.pdf"))).toBe("full");
  });

  it("stop at the site's total, and are not added to a Delivered case", async () => {
    const { store, ada } = await setup({ ...HELP_LIMITS, siteBytes: 100 });
    await store.open(ada.id, help("h1"));
    expect(await store.addFileAsCustomer(ada.id, "h1", file("a.pdf", 100))).toBe("ok");
    expect(await store.addFileAsCustomer(ada.id, "h1", file("b.pdf", 1))).toBe("site-full");
    await store.open(ada.id, help("h2"));
    await walk(store, "h2");
    expect(await store.addFileAsCustomer(ada.id, "h2", file("late.pdf", 1))).toBe("closed");
    expect(await store.addFileAsExpert("h2", EXPERT, file("late.pdf", 1))).toBe("closed");
  });

  it("stop at the caps when they arrive together", async () => {
    const { store, ada } = await setup({ ...HELP_LIMITS, customerFiles: 3, customerMessages: 3 });
    await store.open(ada.id, help("h1"));
    const files = await Promise.all(
      Array.from({ length: 6 }, (_, i) => store.addFileAsCustomer(ada.id, "h1", file(`f${i}.pdf`))),
    );
    expect(files.filter((r) => r === "ok")).toHaveLength(3);
    const notes = await Promise.all(
      Array.from({ length: 6 }, (_, i) => store.addMessageAsCustomer(ada.id, "h1", `m${i}`)),
    );
    expect(notes.filter((r) => r === "ok")).toHaveLength(3);
  });

  it("can be deleted by the customer", async () => {
    const { store, ada } = await setup();
    await store.open(ada.id, help("h1"));
    await store.addFileAsCustomer(ada.id, "h1", file("a.pdf"));
    const [meta] = await store.filesForCustomer(ada.id, "h1");
    expect(await store.deleteFileAsCustomer(ada.id, "h1", meta!.id)).toBe(true);
    expect(await store.filesForCustomer(ada.id, "h1")).toEqual([]);
  });
});

describe("retention", () => {
  it("ends access 90 days after Delivered at once, then deletes the files and says so", async () => {
    const { store, ada } = await setup();
    const t0 = new Date("2027-01-10T00:00:00Z");
    for (const id of ["late", "early", "never", "open"]) {
      await store.open(ada.id, help(id));
      await store.addFileAsCustomer(ada.id, id, file(`${id}.pdf`));
      await store.addMessageAsCustomer(ada.id, id, `note ${id}`);
    }
    await walk(store, "late", t0);
    await walk(store, "early", new Date(t0.getTime() + 2 * DAY));
    const [lateMeta] = await store.filesForExpert("late", t0);
    const lateFile = lateMeta!.id;
    // Before any purge runs, an expired file is already out of reach, by list and by id.
    const day91 = new Date(t0.getTime() + 91 * DAY);
    expect(await store.filesForCustomer(ada.id, "late", day91)).toEqual([]);
    expect(await store.filesForExpert("late", day91)).toEqual([]);
    expect(await store.fileForCustomer(ada.id, "late", lateFile, day91)).toBeUndefined();
    expect(await store.fileForExpert("late", lateFile, day91)).toBeUndefined();
    expect(await store.fileForCustomer(ada.id, "late", lateFile, t0)).toBeDefined();
    // The purge deletes the bytes and marks the case.
    expect(await store.purgeExpiredFiles(day91)).toBe(1);
    expect((await store.getForCustomer(ada.id, "late"))?.filesRemovedAt).toBeInstanceOf(Date);
    // The bytes are gone, not only hidden: asked about as of a time before they expired.
    expect(await store.fileForExpert("late", lateFile, t0)).toBeUndefined();
    expect(await store.filesForExpert("late", t0)).toEqual([]);
    expect(await store.filesForCustomer(ada.id, "early", day91)).toHaveLength(1);
    expect(await store.filesForCustomer(ada.id, "never", day91)).toHaveLength(1);
    expect(await store.filesForCustomer(ada.id, "open", day91)).toHaveLength(1);
    expect((await store.messagesForCustomer(ada.id, "late"))?.map((m) => m.body)).toEqual([
      "note late",
    ]);
    // Exactly 90 days is still kept; a moment later it is not.
    const day92 = new Date(t0.getTime() + 92 * DAY);
    expect(await store.filesForCustomer(ada.id, "early", day92)).toHaveLength(1);
    expect(await store.purgeExpiredFiles(day92)).toBe(0);
    expect(await store.filesForCustomer(ada.id, "early", new Date(day92.getTime() + 1))).toEqual(
      [],
    );
    expect(await store.purgeExpiredFiles(new Date(day92.getTime() + 1))).toBe(1);
    expect(HELP_LIMITS.fileDays).toBe(90);
  });
});

describe("serialising the caps", () => {
  it("takes the locks that make parallel requests safe on a pooled database, in every method that counts", () => {
    // PGlite has one connection, so a race cannot show here; Neon has five. The race itself runs
    // against a local PostgreSQL when AAG_TEST_PG is set (help.race.test.ts); this checks that
    // each method that checks a cap takes the lock, and that the lock is a row lock.
    const source = readFileSync(new URL("./help.ts", import.meta.url), "utf8");
    // The case lock is a row lock, inside the helper itself.
    expect(source).toMatch(/const lockCase[\s\S]{0,400}?\.for\([\s\S]{0,120}?update/);
    expect(source).toMatch(/const lockSite[\s\S]{0,200}?pg_advisory_xact_lock/);
    // Counted in the methods, apart from their own definitions: open and the file add take the
    // site lock; the message add and the file add take the case lock.
    const uses = (name: string) => source.split(new RegExp(`await ${name}\\(tx`)).length - 1;
    expect(uses("lockSite")).toBeGreaterThanOrEqual(2);
    expect(uses("lockCase")).toBeGreaterThanOrEqual(2);
  });
});

describe("the notice to the customer", () => {
  it("is claimed once per quiet period, and released when the mail fails", async () => {
    const { store, ada } = await setup();
    await store.open(ada.id, help("h1"));
    const t = new Date("2027-01-10T10:00:00Z");
    const min = (n: number) => new Date(t.getTime() + n * 60_000);
    expect(HELP_LIMITS.noticeMinutes).toBe(10);
    expect(await store.claimNotice("h1", t)).toBe(true);
    expect(await store.claimNotice("h1", min(9))).toBe(false);
    expect(await store.claimNotice("h1", min(10))).toBe(true);
    // Two replies at once send one mail.
    const both = await Promise.all([
      store.claimNotice("h1", min(30)),
      store.claimNotice("h1", min(30)),
    ]);
    expect(both.filter(Boolean)).toHaveLength(1);
    await store.releaseNotice("h1", min(10));
    expect(await store.claimNotice("h1", min(31))).toBe(true);
  });
});

describe("deleting an account", () => {
  it("removes its help cases, messages and files, and no one else's", async () => {
    const { customers, store, ada, bob } = await setup();
    await store.open(ada.id, help("h1"));
    await store.addMessageAsCustomer(ada.id, "h1", "hi");
    await store.addFileAsCustomer(ada.id, "h1", file());
    await store.open(bob.id, help("h2"));
    await store.addFileAsCustomer(bob.id, "h2", file());
    await customers.deleteCustomer(ada.id);
    expect((await store.listForExperts()).map((c) => c.id)).toEqual(["h2"]);
    expect(await store.messagesForExpert("h1")).toEqual([]);
    expect(await store.filesForExpert("h1")).toEqual([]);
    expect(await store.filesForCustomer(bob.id, "h2")).toHaveLength(1);
  });
});

describe("text the database cannot hold", () => {
  it("is refused as invalid instead of failing: a NUL in a message", async () => {
    const { store, ada } = await setup();
    await store.open(ada.id, help("h1"));
    expect(await store.addMessageAsCustomer(ada.id, "h1", "a\u0000b")).toBe("invalid");
    expect(await store.addMessageAsCustomer(ada.id, "h1", "ab")).toBe("ok");
  });
});
