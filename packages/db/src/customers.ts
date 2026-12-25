// Customer accounts: an email, one-time sign-in links, sessions and the reports a customer saved.
// Tokens are never stored, only their hashes.
import { and, asc, count, desc, eq, gt, isNull, sql } from "drizzle-orm";
import type { Db } from "./cases";
import * as schema from "./schema";

const { customers, customerLinks, customerSessions, customerTools, savedReports } = schema;

/** The tool is not part of it: it is chosen by the signed-in customer, never carried in a link. */
export type NewSavedReport = Omit<
  typeof savedReports.$inferInsert,
  "createdAt" | "customerId" | "toolId"
>;

/** Anyone can type an email, so accounts and what each holds have ceilings. */
export const MAX_CUSTOMERS = 20_000;
export const MAX_SAVED_PER_CUSTOMER = 50;
export const MAX_TOOLS_PER_CUSTOMER = 25;

export function customerStore(db: Db) {
  return {
    /** The customer for this email, created when new; undefined when the site is full. */
    async upsert(id: string, email: string) {
      const address = email.trim().toLowerCase();
      const [held] = await db.select().from(customers).where(eq(customers.email, address));
      if (held) return held;
      const [row] = await db.select({ rows: count() }).from(customers);
      if (row!.rows >= MAX_CUSTOMERS) return undefined;
      await db.insert(customers).values({ id, email: address }).onConflictDoNothing();
      const [made] = await db.select().from(customers).where(eq(customers.email, address));
      return made;
    },
    /** The customer for this email when there is one; nothing is created. */
    async find(email: string) {
      const [held] = await db
        .select()
        .from(customers)
        .where(eq(customers.email, email.trim().toLowerCase()));
      return held;
    },
    /**
     * False when this customer already holds as many reports as allowed, or the tool is not one of
     * theirs. A report saved again without a tool stays in the tool it was in.
     */
    async saveReport(
      customerId: string,
      report: NewSavedReport,
      toolId?: string,
    ): Promise<boolean> {
      if (toolId && !(await this.tool(customerId, toolId))) return false;
      const [held] = await db
        .select({ id: savedReports.id })
        .from(savedReports)
        .where(and(eq(savedReports.customerId, customerId), eq(savedReports.id, report.id)));
      if (!held) {
        const [row] = await db
          .select({ rows: count() })
          .from(savedReports)
          .where(eq(savedReports.customerId, customerId));
        if (row!.rows >= MAX_SAVED_PER_CUSTOMER) return false;
      }
      await db
        .insert(savedReports)
        .values({
          ...report,
          ruleSnapshot: report.ruleSnapshot ?? "",
          customerId,
          toolId: toolId ?? null,
        })
        .onConflictDoUpdate({
          target: [savedReports.customerId, savedReports.id],
          // No snapshot given (an older pending link) means none: never keep one beside new answers.
          set: {
            ...report,
            ruleSnapshot: report.ruleSnapshot ?? "",
            ...(toolId ? { toolId } : {}),
            createdAt: new Date(),
          },
        });
      return true;
    },
    async addLink(
      customerId: string,
      tokenHash: string,
      expiresAt: Date,
      pendingReport?: NewSavedReport,
    ) {
      await db.insert(customerLinks).values({
        tokenHash,
        customerId,
        expiresAt,
        pendingReport: pendingReport ?? null,
      });
    },
    /** Uses the link up, marks the address verified and files its pending report. Nothing when it is unknown, used or old. */
    async useLink(tokenHash: string, now = new Date()) {
      const used = await db
        .update(customerLinks)
        .set({ usedAt: now })
        .where(
          and(
            eq(customerLinks.tokenHash, tokenHash),
            isNull(customerLinks.usedAt),
            gt(customerLinks.expiresAt, now),
          ),
        )
        .returning({
          customerId: customerLinks.customerId,
          pendingReport: customerLinks.pendingReport,
        });
      const customerId = used[0]?.customerId;
      if (!customerId) return undefined;
      await db.update(customers).set({ verifiedAt: now }).where(eq(customers.id, customerId));
      // Proven now: the report saved with this address joins the account.
      const pending = used[0]?.pendingReport as NewSavedReport | null | undefined;
      if (pending) await this.saveReport(customerId, pending);
      return customerId;
    },
    async startSession(customerId: string, tokenHash: string, expiresAt: Date) {
      await db.insert(customerSessions).values({ tokenHash, customerId, expiresAt });
    },
    /** The verified customer of a live session. */
    async bySession(tokenHash: string, now = new Date()) {
      const [row] = await db
        .select({ id: customers.id, email: customers.email, verifiedAt: customers.verifiedAt })
        .from(customerSessions)
        .innerJoin(customers, eq(customers.id, customerSessions.customerId))
        .where(and(eq(customerSessions.tokenHash, tokenHash), gt(customerSessions.expiresAt, now)));
      return row?.verifiedAt ? row : undefined;
    },
    async endSession(tokenHash: string) {
      await db.delete(customerSessions).where(eq(customerSessions.tokenHash, tokenHash));
    },
    /** Newest first. */
    reports: (customerId: string) =>
      db
        .select()
        .from(savedReports)
        .where(eq(savedReports.customerId, customerId))
        .orderBy(desc(savedReports.createdAt)),
    async report(customerId: string, id: string) {
      const [row] = await db
        .select()
        .from(savedReports)
        .where(and(eq(savedReports.customerId, customerId), eq(savedReports.id, id)));
      return row;
    },
    async deleteReport(customerId: string, id: string) {
      await db
        .delete(savedReports)
        .where(and(eq(savedReports.customerId, customerId), eq(savedReports.id, id)));
    },
    /** The customer's tools, oldest first. */
    tools: (customerId: string) =>
      db
        .select()
        .from(customerTools)
        .where(eq(customerTools.customerId, customerId))
        .orderBy(asc(customerTools.createdAt), asc(customerTools.id)),
    /** One of this customer's tools; another customer's is never found. */
    async tool(customerId: string, id: string) {
      const [row] = await db
        .select()
        .from(customerTools)
        .where(and(eq(customerTools.customerId, customerId), eq(customerTools.id, id)));
      return row;
    },
    /** This customer's tool of that name (any case), when they have one. */
    async toolNamed(customerId: string, name: string) {
      const [row] = await db
        .select()
        .from(customerTools)
        .where(
          and(
            eq(customerTools.customerId, customerId),
            sql`lower(${customerTools.name}) = ${name.trim().toLowerCase()}`,
          ),
        )
        .orderBy(asc(customerTools.createdAt), asc(customerTools.id));
      return row;
    },
    /** The new tool; nothing when this customer already holds as many as allowed. */
    async addTool(customerId: string, id: string, name: string, source: string) {
      const [row] = await db
        .select({ rows: count() })
        .from(customerTools)
        .where(eq(customerTools.customerId, customerId));
      if (row!.rows >= MAX_TOOLS_PER_CUSTOMER) return undefined;
      await db.insert(customerTools).values({ id, customerId, name, source });
      return this.tool(customerId, id);
    },
    /** False when this customer has no such tool. */
    async renameTool(customerId: string, id: string, name: string, source: string) {
      const done = await db
        .update(customerTools)
        .set({ name, source })
        .where(and(eq(customerTools.customerId, customerId), eq(customerTools.id, id)))
        .returning({ id: customerTools.id });
      return done.length > 0;
    },
    /** Removes the tool and keeps its reports (they are then in no tool). False when not theirs. */
    async removeTool(customerId: string, id: string) {
      const done = await db
        .delete(customerTools)
        .where(and(eq(customerTools.customerId, customerId), eq(customerTools.id, id)))
        .returning({ id: customerTools.id });
      return done.length > 0;
    },
    /** The account, its sessions, links and reports (they cascade). */
    async deleteCustomer(customerId: string) {
      await db.delete(customers).where(eq(customers.id, customerId));
    },
  };
}
