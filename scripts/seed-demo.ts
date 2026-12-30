// One-off: fills a NEW, EMPTY database with invented demo data, for a demo of the site.
//
//   DEMO_DATABASE_URL=<new database> CONFIRM_DEMO_SEED=yes pnpm exec tsx scripts/seed-demo.ts
//
// The tables must already exist (run the migrations on that database first, on purpose). The
// script reads only DEMO_DATABASE_URL, refuses without CONFIRM_DEMO_SEED=yes, refuses when that URL
// is the same as DATABASE_URL, and aborts when the database already holds customers, cases, log
// rows, help requests, messages or staff. All of it is invented: `.example.test` addresses, made-up
// firms, tools and people. No passwords, tokens or secrets are created. Dates are relative to the run.
import { randomBytes } from "node:crypto";
import { findBannedWording, FULL_SCENARIOS } from "../packages/engine/src/index";
import {
  connectRemoteDb,
  schema,
  tableCounts,
  type Db,
  type NewAssessment,
  type NewSavedReport,
} from "../packages/db/src/index";
import { sampleFlow } from "../apps/web/src/lib/sample-flow";
import { assessmentFrom } from "../apps/web/src/server/assessments";
import { caseFrom } from "../apps/web/src/server/cases";
import { documentChoices } from "../apps/web/src/server/help-request";
import { keyedTasks } from "../apps/web/src/server/report-todos";
import { savedReportFrom } from "../apps/web/src/server/saved-report";
import { LAW_CONSENT } from "../apps/web/src/server/law-notices";
import { ANSWERED, CHANGED, CONTACT } from "../apps/web/src/app/expert/case-state";
import { REFERENCE_PARTS } from "../apps/web/src/app/expert/parts";

type Env = Record<string, string | undefined>;

/** The target URL, or an error saying why this run must not go ahead. */
export function targetFrom(env: Env): string {
  const url = env.DEMO_DATABASE_URL?.trim();
  if (!url) throw new Error("DEMO_DATABASE_URL is not set: nothing to seed.");
  if (env.CONFIRM_DEMO_SEED !== "yes") {
    throw new Error("Set CONFIRM_DEMO_SEED=yes to confirm this is the demo database.");
  }
  if (env.DATABASE_URL?.trim() === url) {
    throw new Error("DEMO_DATABASE_URL is the same as DATABASE_URL: refusing.");
  }
  return url;
}

/** What makes a database "not empty": anything a person or an earlier seed could have put there. */
const MUST_BE_EMPTY = [
  "customers",
  "cases",
  "assessments",
  "help_cases",
  "messages",
  "staff",
] as const;

export async function assertEmpty(db: Db): Promise<void> {
  const counts = await tableCounts(db);
  const held = MUST_BE_EMPTY.filter((table) => {
    if (counts[table] === undefined) throw new Error(`Table ${table} is missing: run migrations.`);
    return counts[table] > 0;
  });
  if (held.length) throw new Error(`The database is not empty (${held.join(", ")}): aborting.`);
}

const DAY = 86_400_000;
const HOUR = 3_600_000;

/** A fixed, valid version-4 id, so the same run makes the same check ids. */
const checkId = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

interface ToolSpec {
  /** A scenario of the engine, or the front-page sample. */
  scenario: string;
  name: string;
  link: string;
  daysAgo: number;
  /** In the log the experts read (the customer kept "keep a copy" ticked). */
  logged: boolean;
}
interface CustomerSpec {
  name: string;
  email: string;
  daysAgo: number;
  notices: boolean;
  tools: ToolSpec[];
}

const CUSTOMERS: CustomerSpec[] = [
  {
    name: "Fenwick Staffing Ltd",
    email: "hr@fenwick-staffing.example.test",
    daysAgo: 88,
    notices: true,
    tools: [
      {
        scenario: "H1",
        name: "TalentSift CV Screener",
        link: "https://talentsift.example/product",
        daysAgo: 84,
        logged: true,
      },
      { scenario: "SAMPLE", name: "Fenwick Helpdesk Bot", link: "", daysAgo: 61, logged: true },
      {
        scenario: "H4",
        name: "FormFlow Application Tidier",
        link: "https://formflow.example/tidier",
        daysAgo: 20,
        logged: true,
      },
    ],
  },
  {
    name: "Larkspur Credit Cooperative",
    email: "risk@larkspur-credit.example.test",
    daysAgo: 80,
    notices: false,
    tools: [
      {
        scenario: "H10",
        name: "ScoreWise Credit Model",
        link: "https://scorewise.example",
        daysAgo: 72,
        logged: true,
      },
      { scenario: "H6", name: "Member Letters Writer", link: "", daysAgo: 33, logged: true },
    ],
  },
  {
    name: "Orchard Support Ltd",
    email: "ops@orchard-support.example.test",
    daysAgo: 50,
    notices: true,
    tools: [{ scenario: "SAMPLE", name: "Orchard Reply", link: "", daysAgo: 45, logged: true }],
  },
  {
    name: "Northgate Municipal Services",
    email: "digital@northgate-municipal.example.test",
    daysAgo: 30,
    notices: false,
    tools: [{ scenario: "H3", name: "WorkRoster Monitor", link: "", daysAgo: 27, logged: false }],
  },
  {
    name: "Quillon Labs GmbH",
    email: "legal@quillon-labs.example.test",
    daysAgo: 56,
    notices: true,
    tools: [
      {
        scenario: "H11",
        name: "Quillon Base Model",
        link: "https://quillon-labs.example/base",
        daysAgo: 52,
        logged: false,
      },
      {
        scenario: "H15",
        name: "Quillon Open Weights",
        link: "https://quillon-labs.example/open",
        daysAgo: 9,
        logged: false,
      },
    ],
  },
  {
    name: "Marlow & Vance Recruitment",
    email: "people@marlow-vance.example.test",
    daysAgo: 18,
    notices: false,
    tools: [
      {
        scenario: "H8",
        name: "InterviewLens Video Scorer",
        link: "https://interviewlens.example",
        daysAgo: 15,
        logged: true,
      },
      {
        scenario: "H13",
        name: "Atlas Resume Parser",
        link: "https://atlas-parser.example",
        daysAgo: 5,
        logged: true,
      },
      { scenario: "H9", name: "Marlow Careers Chat", link: "", daysAgo: 2, logged: true },
    ],
  },
];

/** Checks made by visitors who never saved a report: only the log knows them. */
const VISITORS = [
  {
    scenario: "H2",
    company: "Beacon Hire Start-up",
    tool: "RankRight Candidate Ranker",
    daysAgo: 40,
    seen: 3,
  },
  {
    scenario: "H5",
    company: "Ironbridge Workwear Co",
    tool: "ShiftSense Profiler",
    daysAgo: 24,
    seen: 1,
  },
  { scenario: "H12", company: "Kestrel Talent Inc", tool: "PilotRank Beta", daysAgo: 11, seen: 2 },
] as const;

const STAFF = [
  { email: "expert.one@staff.example.test", role: "expert" },
  { email: "admin.demo@staff.example.test", role: "admin" },
] as const;

const FOUNDER_MESSAGES = [
  {
    name: "Ines Roca",
    email: "ines@mailbox.example.test",
    kind: "Question",
    daysAgo: 38,
    status: "archived",
    body: "Do you cover tools that only summarise internal documents?",
  },
  {
    name: "Tomas Vale",
    email: "tomas@mailbox.example.test",
    kind: "Partnership",
    daysAgo: 14,
    status: "read",
    body: "We train HR teams and would like to show your tool in a workshop.",
  },
  {
    name: "Greta Holm",
    email: "greta@mailbox.example.test",
    kind: "Question",
    daysAgo: 3,
    status: "new",
    body: "Is there a way to export the to-do list for our auditor?",
  },
] as const;

function savedFor(scenario: string, company: string, tool: string, link: string, check: string) {
  const base =
    scenario === "SAMPLE"
      ? { ...sampleFlow(), started: true, confirmed: true }
      : (() => {
          const s = FULL_SCENARIOS.find((x) => x.id === scenario);
          if (!s) throw new Error(`No scenario ${scenario}`);
          return { started: true, confirmed: true, answers: s.facts, order: Object.keys(s.facts) };
        })();
  return JSON.stringify({ ...base, company, tool, link, check });
}

/** Every text this script writes by hand is held to the product's wording rules. */
function clean<T extends string>(text: T): T {
  const banned = findBannedWording(text);
  if (banned.length)
    throw new Error(`Demo text uses banned wording (${banned.join(", ")}): ${text}`);
  return text;
}

export interface SeedSummary {
  counts: Record<string, number>;
}

export async function seedDemo(db: Db, now: Date = new Date()): Promise<SeedSummary> {
  await assertEmpty(db);
  const ago = (days: number, hour = 9) => {
    const d = new Date(now.getTime() - days * DAY);
    d.setUTCHours(hour, 0, 0, 0);
    return d;
  };
  const dayOf = (days: number) => new Date(now.getTime() + days * DAY).toISOString().slice(0, 10);

  await db.transaction(async (tx) => {
    const { customers, customerTools, savedReports, assessments, cases, referenceAnswers } = schema;
    const { reportTodos, helpCases, helpMessages, mailNotices, messages, staff } = schema;
    const t = tx as unknown as Db;

    for (const person of STAFF) {
      await t.insert(staff).values({ ...person, addedBy: "demo seed", createdAt: ago(85) });
    }

    // customers, tools, saved reports, log rows
    interface Made {
      customerId: string;
      toolId: string;
      saved: string;
      report: NewSavedReport;
      spec: ToolSpec;
      company: string;
      at: Date;
    }
    const made: Made[] = [];
    let n = 0;
    for (const [ci, c] of CUSTOMERS.entries()) {
      const customerId = `demo-customer-${ci + 1}`;
      await t.insert(customers).values({
        id: customerId,
        email: c.email,
        createdAt: ago(c.daysAgo),
        verifiedAt: ago(c.daysAgo, 10),
        lawNoticesAt: c.notices ? ago(c.daysAgo - 1, 11) : null,
        lawNoticesVersion: c.notices ? LAW_CONSENT.version : null,
        unsubscribeToken: c.notices ? randomBytes(16).toString("hex") : null,
      });
      for (const [ti, spec] of c.tools.entries()) {
        n += 1;
        const toolId = `demo-tool-${ci + 1}-${ti + 1}`;
        const at = ago(spec.daysAgo, 8 + ((n * 3) % 9));
        await t.insert(customerTools).values({
          id: toolId,
          customerId,
          name: clean(spec.name),
          source: spec.link || "An assistant the team uses for member and staff questions",
          createdAt: at,
        });
        const saved = savedFor(spec.scenario, c.name, spec.name, spec.link, checkId(n));
        const report = savedReportFrom(saved);
        if (!report) throw new Error(`Scenario ${spec.scenario} has no result`);
        await t.insert(savedReports).values({
          ...report,
          customerId,
          toolId,
          ruleSnapshot: report.ruleSnapshot ?? "",
          createdAt: at,
        });
        made.push({ customerId, toolId, saved, report, spec, company: c.name, at });
        if (spec.logged) {
          const row = assessmentFrom(saved) as NewAssessment;
          await t.insert(assessments).values({ ...row, createdAt: at, lastSeenAt: at, seen: 1 });
        }
      }
    }
    for (const [vi, v] of VISITORS.entries()) {
      const saved = savedFor(v.scenario, v.company, v.tool, "", checkId(100 + vi));
      const row = assessmentFrom(saved) as NewAssessment;
      await t.insert(assessments).values({
        ...row,
        createdAt: ago(v.daysAgo),
        lastSeenAt: ago(Math.max(v.daysAgo - 4, 0), 15),
        seen: v.seen,
      });
    }
    const byTool = (name: string) => {
      const found = made.find((m) => m.spec.name === name);
      if (!found) throw new Error(`No tool ${name}`);
      return found;
    };

    // to-dos: overdue, due soon, in progress and done, on reports that have a longer list
    const todoPlan: {
      tool: string;
      items: { status: string; due: number | null; owner: string | null; note: string | null }[];
    }[] = [
      {
        tool: "TalentSift CV Screener",
        items: [
          {
            status: "done",
            due: -40,
            owner: "Maya P.",
            note: "Policy filed with the HR handbook.",
          },
          {
            status: "in-progress",
            due: 6,
            owner: "Maya P.",
            note: "Draft with the vendor, waiting on their reply.",
          },
          { status: "open", due: -9, owner: "Jonas K.", note: null },
          { status: "open", due: 21, owner: null, note: null },
        ],
      },
      {
        tool: "ScoreWise Credit Model",
        items: [
          { status: "done", due: -30, owner: "Priya N.", note: null },
          { status: "done", due: -12, owner: "Priya N.", note: "Checked with the model vendor." },
          { status: "in-progress", due: -2, owner: "Luca B.", note: "Overdue: waiting for logs." },
          { status: "open", due: 14, owner: "Luca B.", note: null },
        ],
      },
      {
        tool: "InterviewLens Video Scorer",
        items: [
          {
            status: "in-progress",
            due: 3,
            owner: "Sam O.",
            note: "Stopped the pilot while this is looked at.",
          },
          { status: "open", due: -4, owner: "Sam O.", note: null },
        ],
      },
      {
        tool: "WorkRoster Monitor",
        items: [
          { status: "open", due: 30, owner: "Elif D.", note: "Works council meets next month." },
          { status: "done", due: -15, owner: "Elif D.", note: null },
        ],
      },
      {
        tool: "Fenwick Helpdesk Bot",
        items: [
          { status: "done", due: -50, owner: "Maya P.", note: "Chat notice added to the widget." },
          { status: "open", due: 10, owner: "Maya P.", note: null },
        ],
      },
      {
        tool: "Quillon Base Model",
        items: [
          {
            status: "in-progress",
            due: 25,
            owner: "Jana W.",
            note: "Technical file being collected.",
          },
          { status: "open", due: -6, owner: "Jana W.", note: null },
        ],
      },
    ];
    for (const plan of todoPlan) {
      const m = byTool(plan.tool);
      const keys = keyedTasks(m.saved).map((task) => task.key);
      for (const [i, item] of plan.items.entries()) {
        const key = keys[i];
        if (!key) continue;
        await t.insert(reportTodos).values({
          customerId: m.customerId,
          reportId: m.report.id,
          todoKey: key,
          owner: item.owner ? clean(item.owner) : null,
          due: item.due === null ? null : dayOf(item.due),
          status: item.status,
          note: item.note ? clean(item.note) : null,
          updatedAt: ago(Math.min(m.spec.daysAgo, 3 + i * 2), 14),
        });
      }
    }

    // cases that reached the experts only because the person sent them
    const sent: {
      tool: string;
      email: string | null;
      state: "new" | "review" | "answered";
      changed?: string;
    }[] = [
      { tool: "TalentSift CV Screener", email: null, state: "new" },
      {
        tool: "ScoreWise Credit Model",
        email: "risk@larkspur-credit.example.test",
        state: "review",
      },
      {
        tool: "InterviewLens Video Scorer",
        email: "people@marlow-vance.example.test",
        state: "answered",
      },
      {
        tool: "WorkRoster Monitor",
        email: "digital@northgate-municipal.example.test",
        state: "new",
      },
      {
        tool: "Quillon Base Model",
        email: "legal@quillon-labs.example.test",
        state: "review",
        changed: "Does the tool make or shape decisions about people?",
      },
    ];
    const [expert] = STAFF;
    for (const s of sent) {
      const m = byTool(s.tool);
      const entry = caseFrom(m.saved);
      if (!entry) throw new Error(`No case for ${s.tool}`);
      const sentAt = new Date(m.at.getTime() + 2 * HOUR);
      await t.insert(cases).values({ ...entry, createdAt: sentAt });
      const write = async (part: string, answer: string, by: string, daysAfter: number) => {
        await t.insert(referenceAnswers).values({
          caseId: entry.id,
          part,
          answer: clean(answer),
          author: by,
          updatedAt: new Date(sentAt.getTime() + daysAfter * DAY),
        });
      };
      if (s.email) await write(CONTACT, s.email, "customer", 0);
      if (s.changed) await write(CHANGED, s.changed, "customer", 1);
      if (s.state !== "new") {
        const parts = REFERENCE_PARTS.slice(0, s.state === "answered" ? REFERENCE_PARTS.length : 3);
        for (const [i, part] of parts.entries()) {
          await write(
            part,
            `Reviewed against the saved answers: ${part.replaceAll("-", " ")} noted for this tool.`,
            expert.email,
            1 + (i % 2),
          );
        }
      }
      if (s.state === "answered") await write(ANSWERED, "yes", expert.email, 3);
    }

    // help requests in every state, over several weeks
    const helps: {
      tool: string;
      doc: number;
      status: "new" | "accepted" | "in-progress" | "delivered";
      daysAgo: number;
      note: string;
      thread: { by: "customer" | "expert"; body: string; after: number }[];
    }[] = [
      {
        tool: "TalentSift CV Screener",
        doc: 0,
        status: "new",
        daysAgo: 3,
        note: "We would like a plain-language summary for our recruiters.",
        thread: [],
      },
      {
        tool: "FormFlow Application Tidier",
        doc: 1,
        status: "new",
        daysAgo: 1,
        note: "Is this step needed for a tool that only reformats forms?",
        thread: [],
      },
      {
        tool: "ScoreWise Credit Model",
        doc: 0,
        status: "accepted",
        daysAgo: 12,
        note: "Please check the wording of our member notice.",
        thread: [
          {
            by: "expert",
            body: "Thanks. I have taken this on and will send comments within the week.",
            after: 1,
          },
        ],
      },
      {
        tool: "InterviewLens Video Scorer",
        doc: 0,
        status: "in-progress",
        daysAgo: 21,
        note: "We paused the pilot. What should we record about it?",
        thread: [
          {
            by: "expert",
            body: "I have added a first reply. Please read it and tell me which part is unclear.",
            after: 2,
          },
          { by: "customer", body: "Understood. We will send the pilot dates tomorrow.", after: 3 },
          {
            by: "expert",
            body: "Good. With those dates I can finish the list of what to record.",
            after: 5,
          },
        ],
      },
      {
        tool: "WorkRoster Monitor",
        doc: 0,
        status: "delivered",
        daysAgo: 35,
        note: "Works council asked for a short explanation of the duties.",
        thread: [
          {
            by: "expert",
            body: "My explanation is in this thread: the duties that apply and who in your team owns each.",
            after: 4,
          },
          { by: "customer", body: "Thank you, this is what the council needed.", after: 5 },
        ],
      },
      {
        tool: "Quillon Base Model",
        doc: 1,
        status: "delivered",
        daysAgo: 49,
        note: "Which documents come first for a general-purpose model?",
        thread: [
          {
            by: "expert",
            body: "Start with the technical file and the summary of training content; details are in my reply.",
            after: 3,
          },
        ],
      },
    ];
    for (const [i, h] of helps.entries()) {
      const m = byTool(h.tool);
      const choices = documentChoices(m.saved) ?? [];
      const id = `demo-help-${i + 1}`;
      const createdAt = ago(h.daysAgo, 13);
      const last = h.thread.reduce((x, y) => Math.max(x, y.after), 0);
      const updatedAt = new Date(createdAt.getTime() + last * DAY);
      await t.insert(helpCases).values({
        id,
        customerId: m.customerId,
        reportId: m.report.id,
        createdAt,
        updatedAt,
        company: m.company,
        tool: m.spec.name,
        documentType: choices[h.doc] ?? choices[0]!,
        note: clean(h.note),
        input: m.report.input,
        status: h.status,
        acceptedBy: h.status === "new" ? null : expert.email,
        deliveredAt: h.status === "delivered" ? updatedAt : null,
        notifiedAt: h.thread.some((x) => x.by === "expert") ? updatedAt : null,
      });
      for (const [mi, msg] of h.thread.entries()) {
        await t.insert(helpMessages).values({
          id: `demo-help-${i + 1}-msg-${mi + 1}`,
          caseId: id,
          author: msg.by,
          authorName: msg.by === "expert" ? expert.email : "",
          body: clean(msg.body),
          createdAt: new Date(createdAt.getTime() + msg.after * DAY),
        });
      }
    }

    // law-change mails already sent to people who turned notices on
    for (const [ci, c] of CUSTOMERS.entries()) {
      if (!c.notices) continue;
      await t.insert(mailNotices).values({
        key: `demo-law-mail-1:demo-customer-${ci + 1}`,
        kind: "law-mail",
        customerId: `demo-customer-${ci + 1}`,
        sentAt: ago(7, 7),
      });
    }

    // contact-form messages on the front page
    for (const [i, msg] of FOUNDER_MESSAGES.entries()) {
      await t.insert(messages).values({
        id: `demo-message-${i + 1}`,
        name: msg.name,
        email: msg.email,
        kind: msg.kind,
        body: clean(msg.body),
        status: msg.status,
        createdAt: ago(msg.daysAgo, 16),
      });
    }
  });

  return { counts: await tableCounts(db) };
}

async function main() {
  const url = targetFrom(process.env);
  const { db, close } = connectRemoteDb(url);
  try {
    const { counts } = await seedDemo(db);
    console.log("Demo data written. Rows per table:");
    for (const [table, rows] of Object.entries(counts)) console.log(`  ${table}: ${rows}`);
  } finally {
    await close();
  }
}

// Runs only when started from the command line, never when a test imports it.
if (process.argv[1]?.replaceAll("\\", "/").endsWith("scripts/seed-demo.ts")) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Seeding failed.");
    process.exit(1);
  });
}
