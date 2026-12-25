// Drizzle schema. Every change ships with a migration (`drizzle-kit generate`).
import type { TestCase } from "@aag/engine";
import {
  boolean,
  date,
  foreignKey,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

const at = (name: string) => timestamp(name, { withTimezone: true }).notNull().defaultNow();

/** An assessment that needs an expert (D9). `input` is what the verdicts are worked out from. */
export const cases = pgTable("cases", {
  /** A hash of the input, so sending the same assessment twice stores it once. */
  id: text("id").primaryKey(),
  createdAt: at("created_at"),
  company: text("company").notNull(),
  tool: text("tool").notNull(),
  level: text("level").notNull(),
  role: text("role").notNull(),
  reasons: jsonb("reasons").$type<readonly string[]>().notNull(),
  highStakes: boolean("high_stakes").notNull(),
  input: text("input").notNull(),
  /** Written by a model when an expert asks for it. */
  description: text("description"),
});

/** The expert's answer or correction for one part of a case (D15). */
export const referenceAnswers = pgTable(
  "reference_answers",
  {
    caseId: text("case_id")
      .notNull()
      .references(() => cases.id),
    part: text("part").notNull(),
    answer: text("answer").notNull(),
    author: text("author").notNull(),
    updatedAt: at("updated_at"),
  },
  (table) => [primaryKey({ columns: [table.caseId, table.part] })],
);

/** A test case an expert wrote (D9 a). `data` is the engine's TestCase, checked before saving. */
export const testCases = pgTable("test_cases", {
  id: text("id").primaryKey(),
  data: jsonb("data").$type<TestCase>().notNull(),
  author: text("author").notNull(),
  createdAt: at("created_at"),
  updatedAt: at("updated_at"),
});

/**
 * Every assessment a visitor finished, not only the ones sent to an expert. One row per distinct
 * input; `seen` counts the times the same result was shown again (a reload, a share).
 */
export const assessments = pgTable("assessments", {
  /** A hash of the input, so the same assessment is one row. */
  id: text("id").primaryKey(),
  createdAt: at("created_at"),
  lastSeenAt: at("last_seen_at"),
  seen: integer("seen").notNull().default(1),
  company: text("company").notNull(),
  tool: text("tool").notNull(),
  link: text("link").notNull(),
  role: text("role").notNull(),
  level: text("level").notNull(),
  highStakes: boolean("high_stakes").notNull(),
  applies: integer("applies").notNull(),
  cannotTell: integer("cannot_tell").notNull(),
  doesNotApply: integer("does_not_apply").notNull(),
  reasons: jsonb("reasons").$type<readonly string[]>().notNull(),
  /** What the verdicts are worked out from, so the result can be shown again. */
  input: text("input").notNull(),
});

// Better Auth's own tables, in the shape it expects.
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: at("created_at"),
  updatedAt: at("updated_at"),
});

const owner = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  userId: owner(),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: at("created_at"),
  updatedAt: at("updated_at"),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  userId: owner(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: at("created_at"),
  updatedAt: at("updated_at"),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: at("created_at"),
  updatedAt: at("updated_at"),
});

/** Who may use the expert console. Addresses set where the site is hosted are always admins. */
export const staff = pgTable("staff", {
  email: text("email").primaryKey(),
  /** "admin" runs the site; "expert" works on cases. */
  role: text("role").notNull(),
  addedBy: text("added_by").notNull(),
  /** A hash of the one-time code this person signs up with, and when it stops working. */
  inviteHash: text("invite_hash"),
  inviteExpires: timestamp("invite_expires", { withTimezone: true }),
  createdAt: at("created_at"),
});

/** Messages from the contact form on the front page. */
export const messages = pgTable("messages", {
  id: text("id").primaryKey(),
  createdAt: at("created_at"),
  name: text("name").notNull(),
  email: text("email").notNull(),
  kind: text("kind").notNull(),
  body: text("body").notNull(),
  /** "new", "read" or "archived". */
  status: text("status").notNull().default("new"),
});

/** The words of a public page (front page, privacy), as the admin last saved them. */
export const siteContent = pgTable("site_content", {
  page: text("page").primaryKey(),
  doc: jsonb("doc").$type<unknown>().notNull(),
  updatedAt: at("updated_at"),
  updatedBy: text("updated_by").notNull(),
});

/** Pictures the admin uploaded for the public pages. The id is a hash of the bytes. */
export const siteImages = pgTable("site_images", {
  id: text("id").primaryKey(),
  mime: text("mime").notNull(),
  bytes: integer("bytes").notNull(),
  /** The picture, base64 encoded. */
  data: text("data").notNull(),
  createdAt: at("created_at"),
  createdBy: text("created_by").notNull(),
});

/**
 * A person who saved a report (not staff: those are `staff` and Better Auth's `user`). Created
 * from an email; `verifiedAt` is set only when they open the sign-in link we sent to it.
 */
export const customers = pgTable("customers", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  createdAt: at("created_at"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
});

const customerRef = () =>
  text("customer_id")
    .notNull()
    .references(() => customers.id, { onDelete: "cascade" });

/** A one-time sign-in link: only a hash of its token is kept. */
export const customerLinks = pgTable("customer_links", {
  tokenHash: text("token_hash").primaryKey(),
  customerId: customerRef(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  /**
   * A report saved with this address before it was proven: it joins the account only when this
   * link is opened, so a typed address cannot put anything into someone else's account.
   */
  pendingReport: jsonb("pending_report").$type<Record<string, unknown>>(),
});

/** A signed-in browser: only a hash of the cookie's token is kept. */
export const customerSessions = pgTable("customer_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  customerId: customerRef(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: at("created_at"),
});

/** A report a customer saved. `input` is the checked answers; the verdicts are worked out again. */
export const savedReports = pgTable(
  "saved_reports",
  {
    customerId: customerRef(),
    /** The check's id (the browser's random one), so saving the same check twice keeps one row. */
    id: text("id").notNull(),
    createdAt: at("created_at"),
    company: text("company").notNull(),
    tool: text("tool").notNull(),
    applies: integer("applies").notNull(),
    cannotTell: integer("cannot_tell").notNull(),
    doesNotApply: integer("does_not_apply").notNull(),
    /** The knowledge-base version the verdicts were worked out against. */
    knowledgeVersion: text("knowledge_version").notNull(),
    input: text("input").notNull(),
  },
  (table) => [primaryKey({ columns: [table.customerId, table.id] })],
);

/**
 * What a customer records against one to-do of a saved report. `todoKey` comes from the report's
 * own to-do list (engine `todoKeys`); a row exists only for a to-do someone has touched.
 */
export const reportTodos = pgTable(
  "report_todos",
  {
    customerId: text("customer_id").notNull(),
    reportId: text("report_id").notNull(),
    todoKey: text("todo_key").notNull(),
    owner: text("owner"),
    due: date("due", { mode: "string" }),
    status: text("status").notNull().default("open"),
    note: text("note"),
    updatedAt: at("updated_at"),
  },
  (table) => [
    primaryKey({ columns: [table.customerId, table.reportId, table.todoKey] }),
    // Goes with the saved report: deleting it, or the account, deletes its to-do notes.
    foreignKey({
      name: "report_todos_report_fk",
      columns: [table.customerId, table.reportId],
      foreignColumns: [savedReports.customerId, savedReports.id],
    }).onDelete("cascade"),
  ],
);
