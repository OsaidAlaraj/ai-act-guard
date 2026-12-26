import { customerStore, noticeStore, openLocalDb, type Db } from "@aag/db";
import { FULL_SCENARIOS, PROVISIONS_2026_11, findBannedWording, runFull } from "@aag/engine";
import { describe, expect, it } from "vitest";
import type { Lookup } from "@aag/engine";
import { lawNoticesOpen, optIn, runLawNotices, LAW_CONSENT } from "./law-notices";
import type { Mail } from "./mail";
import { savedReportFrom } from "./saved-report";

const env = {
  CRON_SECRET: "a-secret-of-enough-length",
  AAG_MAIL_TEST: "1",
  AAG_SITE_URL: "http://localhost:3000",
};
const scenario = FULL_SCENARIOS.find((s) => s.id === "H1")!;
const report = (id: string) => ({
  ...savedReportFrom(
    JSON.stringify({
      started: true,
      company: "Northstar",
      tool: "Screener",
      order: runFull(scenario.facts).questionsAsked,
      answers: scenario.facts,
    }),
  )!,
  id,
});
const real: Lookup = (id) => PROVISIONS_2026_11.find((p) => p.id === id);
/** Today's content with one cited article reworded. */
const reworded =
  (suffix: string): Lookup =>
  (id) =>
    id === "AIA-Art6-2" ? { ...real(id)!, text: `${real(id)!.text} ${suffix}` } : real(id);

async function customer(db: Db, id: string, reports = 1) {
  const store = customerStore(db);
  await store.upsert(id, `${id}@example.test`);
  await store.addLink(id, `hash-${id}`, new Date(Date.now() + 60_000));
  await store.useLink(`hash-${id}`);
  for (let i = 0; i < reports; i++) await store.saveReport(id, report(`${id}-r${i}`));
}

function outbox() {
  const sent: Mail[] = [];
  return { sent, send: async (mail: Mail) => (sent.push(mail), true) };
}

describe("law-change notices", () => {
  it("writes only to people who asked, once for each change", async () => {
    const db = await openLocalDb();
    await customer(db, "yes", 2);
    await customer(db, "no");
    await optIn(db, "yes", real);
    const { sent, send } = outbox();
    const run = (lookup: Lookup) => runLawNotices({ db, env, send, lookup });

    expect(await run(real)).toMatchObject({ sent: 0 });
    expect(await run(reworded("(amended)"))).toMatchObject({ sent: 1, failed: 0 });
    expect(await run(reworded("(amended)"))).toMatchObject({ sent: 0 });
    expect(sent.map((m) => m.to)).toEqual(["yes@example.test"]);
    expect(sent[0]!.text).toContain("touches 2 of your saved reports");
    expect(sent[0]!.text).toContain("http://localhost:3000/account\n");
    expect(sent[0]!.text).toMatch(/http:\/\/localhost:3000\/account\/unsubscribe\?token=\S{20,}/);
    expect(sent[0]!.text).toContain("not legal advice");
    // Nothing the customer typed.
    expect(sent[0]!.text).not.toMatch(/Northstar|Screener/);
    expect(findBannedWording(`${sent[0]!.subject}\n${sent[0]!.text}`)).toEqual([]);
    expect(findBannedWording(`${LAW_CONSENT.label} ${LAW_CONSENT.note}`)).toEqual([]);

    // A further change is news again.
    expect(await run(reworded("(amended twice)"))).toMatchObject({ sent: 1 });
    // Turned off: nothing, whatever changes.
    await noticeStore(db).turnOff("yes");
    expect(await run(reworded("(a third time)"))).toMatchObject({ sent: 0 });
  });

  it("does not mail changes that were already on the page when the box was ticked", async () => {
    const db = await openLocalDb();
    await customer(db, "a");
    const { send } = outbox();
    await optIn(db, "a", reworded("(amended)"));
    expect(await runLawNotices({ db, env, send, lookup: reworded("(amended)") })).toMatchObject({
      sent: 0,
    });
  });

  it("does not mail someone who turns notices off while the run is sending", async () => {
    const db = await openLocalDb();
    for (const id of ["a", "b"]) {
      await customer(db, id);
      await optIn(db, id, real);
    }
    const sent: string[] = [];
    const send = async (mail: Mail) => {
      sent.push(mail.to);
      const other = mail.to.startsWith("a@") ? "b" : "a";
      await noticeStore(db).turnOff(other);
      return true;
    };
    expect(await runLawNotices({ db, env, send, lookup: reworded("(x)") })).toMatchObject({
      sent: 1,
      failed: 0,
    });
    expect(sent).toHaveLength(1);
  });

  it("sends one mail when two runs overlap", async () => {
    const db = await openLocalDb();
    await customer(db, "a", 3);
    await optIn(db, "a", real);
    const { sent, send } = outbox();
    const once = () => runLawNotices({ db, env, send, lookup: reworded("(amended)") });
    await Promise.all([once(), once()]);
    expect(sent).toHaveLength(1);
  });

  it("stops at the cap per run and per day, and carries on later", async () => {
    const db = await openLocalDb();
    for (const id of ["a", "b", "c"]) {
      await customer(db, id);
      await optIn(db, id, real);
    }
    const { sent, send } = outbox();
    const run = (perDay: number, now = new Date()) =>
      runLawNotices({ db, env, send, lookup: reworded("(amended)"), perRun: 1, perDay, now });
    expect(await run(2)).toMatchObject({ sent: 1, capped: true });
    expect(await run(2)).toMatchObject({ sent: 1 });
    expect(await run(2)).toMatchObject({ sent: 0, capped: true });
    expect(await run(2, new Date(Date.now() + 25 * 3_600_000))).toMatchObject({ sent: 1 });
    expect(new Set(sent.map((m) => m.to)).size).toBe(3);
  });

  it("tries a failed mail again on the next run", async () => {
    const db = await openLocalDb();
    await customer(db, "a");
    await optIn(db, "a", real);
    const lookup = reworded("(amended)");
    for (const send of [
      async () => false,
      async (): Promise<boolean> => {
        throw new Error("down");
      },
    ]) {
      expect(await runLawNotices({ db, env, send, lookup })).toMatchObject({ sent: 0, failed: 1 });
    }
    expect(await runLawNotices({ db, env, send: outbox().send, lookup })).toMatchObject({
      sent: 1,
    });
  });

  it("is closed without a secret or a way to send, and then claims nothing", async () => {
    const db = await openLocalDb();
    await customer(db, "a");
    await optIn(db, "a", real);
    const { sent, send } = outbox();
    for (const broken of [
      { ...env, CRON_SECRET: "" },
      { ...env, CRON_SECRET: "short" },
      { ...env, AAG_MAIL_TEST: "" },
    ]) {
      expect(lawNoticesOpen(broken)).toBe(false);
      expect(
        await runLawNotices({ db, env: broken, send, lookup: reworded("(amended)") }),
      ).toMatchObject({ sent: 0 });
    }
    expect(lawNoticesOpen(env)).toBe(true);
    expect(sent).toEqual([]);
    expect(await noticeStore(db).countSince("law", new Date(0))).toBe(0);
  });
});
