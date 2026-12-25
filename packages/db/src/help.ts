// Help cases: a customer asks an expert for help on one to-do; messages and files go both ways.
// Authorisation lives in the signatures: a customer method always takes the owner's id and selects
// named columns only (never the expert's address); expert methods never select the customer.
import { randomUUID } from "node:crypto";
import { and, asc, count, desc, eq, gte, inArray, isNull, lt, ne, or, sql } from "drizzle-orm";
import type { Db } from "./cases";
import * as schema from "./schema";

const { customers, helpCases, helpFiles, helpMessages } = schema;

export const HELP_STATUSES = ["new", "accepted", "in-progress", "delivered"] as const;
export type HelpStatus = (typeof HELP_STATUSES)[number];

export interface HelpLimits {
  /** Unfinished cases one customer may hold, and the whole site. */
  openCases: number;
  siteOpenCases: number;
  /** Messages in a case, and how many of them the customer may write (the rest is the expert's). */
  messages: number;
  customerMessages: number;
  messageChars: number;
  /** Files in a case and how many are the customer's; bytes likewise, and for the whole site. */
  caseFiles: number;
  customerFiles: number;
  caseBytes: number;
  customerBytes: number;
  siteBytes: number;
  /** Days a file is kept after Delivered. */
  fileDays: number;
  /** Quiet minutes between two mails about one case. */
  noticeMinutes: number;
}

const MiB = 1024 * 1024;
export const HELP_LIMITS: HelpLimits = {
  openCases: 10,
  siteOpenCases: 500,
  messages: 200,
  customerMessages: 100,
  messageChars: 4_000,
  caseFiles: 8,
  customerFiles: 5,
  caseBytes: 16 * MiB,
  customerBytes: 8 * MiB,
  siteBytes: 1024 * MiB,
  fileDays: 90,
  noticeMinutes: 10,
};

export type NewHelpCase = Pick<
  typeof helpCases.$inferInsert,
  "id" | "reportId" | "company" | "tool" | "documentType" | "note" | "input"
>;
export interface NewHelpFile {
  name: string;
  kind: "pdf" | "docx";
  data: Buffer;
}

export type OpenResult = "opened" | "too-many" | "site-full";
export type AddResult = "ok" | "not-found" | "invalid" | "full" | "site-full" | "closed";

const DAY = 86_400_000;
/** One number for every lock of the site-wide counts. */
const SITE_LOCK = 470_047;

/** What a customer sees of a case: nothing about staff, and not the report copy. */
const forCustomerColumns = {
  id: helpCases.id,
  reportId: helpCases.reportId,
  company: helpCases.company,
  tool: helpCases.tool,
  documentType: helpCases.documentType,
  note: helpCases.note,
  status: helpCases.status,
  createdAt: helpCases.createdAt,
  updatedAt: helpCases.updatedAt,
  deliveredAt: helpCases.deliveredAt,
  filesRemovedAt: helpCases.filesRemovedAt,
};
/** What staff see of a case: everything but who owns it. */
const forExpertColumns = {
  ...forCustomerColumns,
  acceptedBy: helpCases.acceptedBy,
  notifiedAt: helpCases.notifiedAt,
};

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export function helpStore(db: Db, limits: HelpLimits = HELP_LIMITS) {
  /** Files whose case is not past its time, as of `now`. */
  const kept = (now: Date) =>
    or(
      isNull(helpCases.deliveredAt),
      gte(helpCases.deliveredAt, new Date(now.getTime() - limits.fileDays * DAY)),
    );
  const ownedBy = (customerId: string, caseId: string) =>
    and(eq(helpCases.id, caseId), eq(helpCases.customerId, customerId));

  /** Serialises everything that changes one case, also across the pool's connections. */
  const lockCase = async (tx: Tx, caseId: string) => {
    const [row] = await tx
      .select({ id: helpCases.id, status: helpCases.status, customerId: helpCases.customerId })
      .from(helpCases)
      .where(eq(helpCases.id, caseId))
      .for("update");
    return row;
  };
  const lockSite = (tx: Tx) => tx.execute(sql`select pg_advisory_xact_lock(${SITE_LOCK})`);

  async function addMessage(
    caseId: string,
    author: "customer" | "expert",
    authorName: string,
    text: string,
    ownerId?: string,
  ): Promise<AddResult> {
    const body = text.trim();
    return db.transaction(async (tx) => {
      const held = await lockCase(tx, caseId);
      if (!held || (ownerId !== undefined && held.customerId !== ownerId)) return "not-found";
      // A NUL cannot be stored in text; it is refused, not turned into a server error.
      if (!body || body.length > limits.messageChars || body.includes("\u0000")) return "invalid";
      const [all] = await tx
        .select({ n: count() })
        .from(helpMessages)
        .where(eq(helpMessages.caseId, caseId));
      if (all!.n >= limits.messages) return "full";
      if (author === "customer") {
        const [mine] = await tx
          .select({ n: count() })
          .from(helpMessages)
          .where(and(eq(helpMessages.caseId, caseId), eq(helpMessages.author, "customer")));
        if (mine!.n >= limits.customerMessages) return "full";
      }
      await tx.insert(helpMessages).values({ id: randomUUID(), caseId, author, authorName, body });
      await tx.update(helpCases).set({ updatedAt: new Date() }).where(eq(helpCases.id, caseId));
      return "ok";
    });
  }

  async function addFile(
    caseId: string,
    by: "customer" | "expert",
    uploader: string,
    file: NewHelpFile,
    ownerId?: string,
  ): Promise<AddResult> {
    const size = file.data.length;
    return db.transaction(async (tx) => {
      await lockSite(tx);
      const held = await lockCase(tx, caseId);
      if (!held || (ownerId !== undefined && held.customerId !== ownerId)) return "not-found";
      if (held.status === "delivered") return "closed";
      const [site] = await tx
        .select({ bytes: sql<number>`coalesce(sum(${helpFiles.bytes}), 0)::float8` })
        .from(helpFiles);
      if (site!.bytes + size > limits.siteBytes) return "site-full";
      const [all] = await tx
        .select({ n: count(), bytes: sql<number>`coalesce(sum(${helpFiles.bytes}), 0)::float8` })
        .from(helpFiles)
        .where(eq(helpFiles.caseId, caseId));
      if (all!.n >= limits.caseFiles || all!.bytes + size > limits.caseBytes) return "full";
      if (by === "customer") {
        const [mine] = await tx
          .select({ n: count(), bytes: sql<number>`coalesce(sum(${helpFiles.bytes}), 0)::float8` })
          .from(helpFiles)
          .where(and(eq(helpFiles.caseId, caseId), eq(helpFiles.uploadedBy, "customer")));
        if (mine!.n >= limits.customerFiles || mine!.bytes + size > limits.customerBytes) {
          return "full";
        }
      }
      await tx.insert(helpFiles).values({
        id: randomUUID(),
        caseId,
        uploadedBy: by,
        uploader,
        name: file.name,
        kind: file.kind,
        bytes: size,
        data: file.data.toString("base64"),
      });
      await tx.update(helpCases).set({ updatedAt: new Date() }).where(eq(helpCases.id, caseId));
      return "ok";
    });
  }

  const fileMeta = {
    id: helpFiles.id,
    name: helpFiles.name,
    kind: helpFiles.kind,
    bytes: helpFiles.bytes,
    uploadedBy: helpFiles.uploadedBy,
    createdAt: helpFiles.createdAt,
  };
  const readFile = (
    row: { name: string; kind: string; data: string } | undefined,
  ): { name: string; kind: "pdf" | "docx"; data: Buffer } | undefined =>
    row && {
      name: row.name,
      kind: row.kind as "pdf" | "docx",
      data: Buffer.from(row.data, "base64"),
    };

  return {
    /** Opens a case for this customer, unless they or the site hold as many as allowed. */
    async open(customerId: string, entry: NewHelpCase): Promise<OpenResult> {
      return db.transaction(async (tx) => {
        await lockSite(tx);
        await tx
          .select({ id: customers.id })
          .from(customers)
          .where(eq(customers.id, customerId))
          .for("update");
        const [site] = await tx
          .select({ n: count() })
          .from(helpCases)
          .where(ne(helpCases.status, "delivered"));
        if (site!.n >= limits.siteOpenCases) return "site-full";
        const [mine] = await tx
          .select({ n: count() })
          .from(helpCases)
          .where(and(eq(helpCases.customerId, customerId), ne(helpCases.status, "delivered")));
        if (mine!.n >= limits.openCases) return "too-many";
        await tx.insert(helpCases).values({ ...entry, customerId });
        return "opened";
      });
    },

    // ---- the customer's side: every call names the owner ----
    forCustomer: (customerId: string) =>
      db
        .select(forCustomerColumns)
        .from(helpCases)
        .where(eq(helpCases.customerId, customerId))
        .orderBy(desc(helpCases.createdAt)),
    async getForCustomer(customerId: string, caseId: string) {
      const [row] = await db
        .select(forCustomerColumns)
        .from(helpCases)
        .where(ownedBy(customerId, caseId));
      return row;
    },
    /** Nothing when the case is not this customer's. */
    async messagesForCustomer(customerId: string, caseId: string) {
      const [held] = await db
        .select({ id: helpCases.id })
        .from(helpCases)
        .where(ownedBy(customerId, caseId));
      if (!held) return undefined;
      return db
        .select({
          id: helpMessages.id,
          author: helpMessages.author,
          body: helpMessages.body,
          createdAt: helpMessages.createdAt,
        })
        .from(helpMessages)
        .where(eq(helpMessages.caseId, caseId))
        .orderBy(asc(helpMessages.seq));
    },
    addMessageAsCustomer: (customerId: string, caseId: string, body: string) =>
      addMessage(caseId, "customer", "", body, customerId),
    addFileAsCustomer: (customerId: string, caseId: string, file: NewHelpFile) =>
      addFile(caseId, "customer", "", file, customerId),
    async filesForCustomer(customerId: string, caseId: string, now = new Date()) {
      return db
        .select(fileMeta)
        .from(helpFiles)
        .innerJoin(helpCases, eq(helpCases.id, helpFiles.caseId))
        .where(and(ownedBy(customerId, caseId), kept(now)))
        .orderBy(asc(helpFiles.seq));
    },
    async fileForCustomer(customerId: string, caseId: string, fileId: string, now = new Date()) {
      const [row] = await db
        .select({ name: helpFiles.name, kind: helpFiles.kind, data: helpFiles.data })
        .from(helpFiles)
        .innerJoin(helpCases, eq(helpCases.id, helpFiles.caseId))
        .where(and(ownedBy(customerId, caseId), eq(helpFiles.id, fileId), kept(now)));
      return readFile(row);
    },
    /** A customer deletes only what they uploaded themselves. */
    async deleteFileAsCustomer(customerId: string, caseId: string, fileId: string) {
      const [mine] = await db
        .select({ id: helpCases.id })
        .from(helpCases)
        .where(ownedBy(customerId, caseId));
      if (!mine) return false;
      const gone = await db
        .delete(helpFiles)
        .where(
          and(
            eq(helpFiles.id, fileId),
            eq(helpFiles.caseId, caseId),
            eq(helpFiles.uploadedBy, "customer"),
          ),
        )
        .returning({ id: helpFiles.id });
      return gone.length > 0;
    },
    /** Deletes the case with its messages and files. */
    async withdraw(customerId: string, caseId: string) {
      const gone = await db
        .delete(helpCases)
        .where(ownedBy(customerId, caseId))
        .returning({ id: helpCases.id });
      return gone.length > 0;
    },

    // ---- the expert's side: never the customer ----
    /** Unfinished first, newest first, with who wrote last. */
    async listForExperts() {
      const rows = await db
        .select(forExpertColumns)
        .from(helpCases)
        .orderBy(
          sql`case when ${helpCases.status} = 'delivered' then 1 else 0 end`,
          desc(helpCases.createdAt),
        );
      const last = rows.length
        ? await db
            .select({
              caseId: helpMessages.caseId,
              author: helpMessages.author,
              seq: helpMessages.seq,
            })
            .from(helpMessages)
            .where(
              inArray(
                helpMessages.caseId,
                rows.map((r) => r.id),
              ),
            )
            .orderBy(desc(helpMessages.seq))
        : [];
      return rows.map((r) => ({
        ...r,
        lastAuthor: last.find((m) => m.caseId === r.id)?.author ?? null,
      }));
    },
    async getForExpert(caseId: string) {
      const [row] = await db
        .select({ ...forExpertColumns, input: helpCases.input })
        .from(helpCases)
        .where(eq(helpCases.id, caseId));
      return row;
    },
    messagesForExpert: (caseId: string) =>
      db
        .select({
          id: helpMessages.id,
          author: helpMessages.author,
          authorName: helpMessages.authorName,
          body: helpMessages.body,
          createdAt: helpMessages.createdAt,
        })
        .from(helpMessages)
        .where(eq(helpMessages.caseId, caseId))
        .orderBy(asc(helpMessages.seq)),
    addMessageAsExpert: (caseId: string, expert: string, body: string) =>
      addMessage(caseId, "expert", expert, body),
    addFileAsExpert: (caseId: string, expert: string, file: NewHelpFile) =>
      addFile(caseId, "expert", expert, file),
    async filesForExpert(caseId: string, now = new Date()) {
      return db
        .select(fileMeta)
        .from(helpFiles)
        .innerJoin(helpCases, eq(helpCases.id, helpFiles.caseId))
        .where(and(eq(helpFiles.caseId, caseId), kept(now)))
        .orderBy(asc(helpFiles.seq));
    },
    async fileForExpert(caseId: string, fileId: string, now = new Date()) {
      const [row] = await db
        .select({ name: helpFiles.name, kind: helpFiles.kind, data: helpFiles.data })
        .from(helpFiles)
        .innerJoin(helpCases, eq(helpCases.id, helpFiles.caseId))
        .where(and(eq(helpFiles.caseId, caseId), eq(helpFiles.id, fileId), kept(now)));
      return readFile(row);
    },
    /** One step forward from the status the case is in, or nothing happens. */
    async setStatus(caseId: string, next: HelpStatus, by: string, now = new Date()) {
      const at = HELP_STATUSES.indexOf(next);
      if (at < 1) return false;
      const moved = await db
        .update(helpCases)
        .set({
          status: next,
          updatedAt: now,
          ...(next === "accepted" ? { acceptedBy: by } : {}),
          ...(next === "delivered" ? { deliveredAt: now } : {}),
        })
        .where(and(eq(helpCases.id, caseId), eq(helpCases.status, HELP_STATUSES[at - 1]!)))
        .returning({ id: helpCases.id });
      return moved.length > 0;
    },

    // ---- the mail about a reply ----
    /** The customer's address, for the server only. */
    async notifyAddress(caseId: string) {
      const [row] = await db
        .select({ email: customers.email })
        .from(helpCases)
        .innerJoin(customers, eq(customers.id, helpCases.customerId))
        .where(eq(helpCases.id, caseId));
      return row?.email;
    },
    /** True for the one caller that may send a mail now; the others see false. */
    async claimNotice(caseId: string, now = new Date()) {
      const claimed = await db
        .update(helpCases)
        .set({ notifiedAt: now })
        .where(
          and(
            eq(helpCases.id, caseId),
            or(
              isNull(helpCases.notifiedAt),
              lt(helpCases.notifiedAt, new Date(now.getTime() - limits.noticeMinutes * 60_000 + 1)),
            ),
          ),
        )
        .returning({ id: helpCases.id });
      return claimed.length > 0;
    },
    /** Puts back the time a claim replaced, when the mail could not be sent. */
    async releaseNotice(caseId: string, previous: Date | null) {
      await db.update(helpCases).set({ notifiedAt: previous }).where(eq(helpCases.id, caseId));
    },

    // ---- retention ----
    /** Deletes files whose time ran out and marks their cases; returns how many files went. */
    async purgeExpiredFiles(now = new Date()) {
      const cutoff = new Date(now.getTime() - limits.fileDays * DAY);
      const expired = await db
        .select({ id: helpCases.id })
        .from(helpCases)
        .where(lt(helpCases.deliveredAt, cutoff));
      if (expired.length === 0) return 0;
      const ids = expired.map((c) => c.id);
      const gone = await db
        .delete(helpFiles)
        .where(inArray(helpFiles.caseId, ids))
        .returning({ caseId: helpFiles.caseId });
      const touched = [...new Set(gone.map((g) => g.caseId))];
      if (touched.length) {
        await db
          .update(helpCases)
          .set({ filesRemovedAt: now })
          .where(inArray(helpCases.id, touched));
      }
      return gone.length;
    },
  };
}
