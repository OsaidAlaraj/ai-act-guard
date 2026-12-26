// Drizzle schema. Every change ships with a migration (`drizzle-kit generate`).
import type { TestCase } from "@aag/engine";
import {
  boolean,
  index,
  date,
  foreignKey,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  serial,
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

/** Mails already claimed, so no run or second server sends the same one again. */
export const mailNotices = pgTable(
  "mail_notices",
  {
    key: text("key").primaryKey(),
    /** What the mail was about: "contact", "law" (one report's state) or "law-mail" (one mail). */
    kind: text("kind").notNull(),
    customerId: text("customer_id").references(() => customers.id, { onDelete: "cascade" }),
    sentAt: at("sent_at"),
  },
  (table) => [index("mail_notices_kind_idx").on(table.kind, table.sentAt)],
);

/** Who changed a public page or added a picture, and when. */
export const siteEdits = pgTable("site_edits", {
  id: serial("id").primaryKey(),
  createdAt: at("created_at"),
  /** The page; empty for a picture. */
  page: text("page").notNull(),
  action: text("action").notNull(),
  author: text("author").notNull(),
  /** The parts of the page that changed, or the picture's id. */
  detail: text("detail").notNull().default(""),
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
  /** When they asked for law-change notices; empty means they have not. */
  lawNoticesAt: timestamp("law_notices_at", { withTimezone: true }),
  /** Which consent wording they agreed to. */
  lawNoticesVersion: text("law_notices_version"),
  /** Lets the link in a notice turn notices off without signing in. It can do nothing else. */
  unsubscribeToken: text("unsubscribe_token").unique(),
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

/**
 * An AI tool a customer keeps in their list. `source` is a link or a few words about the tool:
 * customer text, never fetched by the list and never rendered as HTML or a live link.
 */
export const customerTools = pgTable(
  "customer_tools",
  {
    id: text("id").primaryKey(),
    customerId: customerRef(),
    name: text("name").notNull(),
    source: text("source").notNull().default(""),
    createdAt: at("created_at"),
  },
  (table) => [index("customer_tools_customer_idx").on(table.customerId)],
);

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
    /** What the verdicts and cited provisions were when saved (JSON); empty when saved before tracking. */
    ruleSnapshot: text("rule_snapshot").notNull().default(""),
    /** The tool in the customer's list this check belongs to; empty when it is in none. */
    toolId: text("tool_id").references(() => customerTools.id, { onDelete: "set null" }),
  },
  (table) => [primaryKey({ columns: [table.customerId, table.id] })],
);

/**
 * A request a customer made for an expert's help on one to-do of a report. Owned by the customer
 * (it goes with the account); staff see it through the expert methods of `helpStore` only.
 */
export const helpCases = pgTable("help_cases", {
  /** A random id made on the server. */
  id: text("id").primaryKey(),
  customerId: text("customer_id")
    .notNull()
    .references(() => customers.id, { onDelete: "cascade" }),
  /** The saved report this was asked from; the report itself may be deleted later. */
  reportId: text("report_id").notNull(),
  createdAt: at("created_at"),
  updatedAt: at("updated_at"),
  company: text("company").notNull(),
  tool: text("tool").notNull(),
  /** One of the report's to-dos, or "Something else". */
  documentType: text("document_type").notNull(),
  note: text("note").notNull(),
  /** A copy of the report as it was, so the expert sees what the customer saw. */
  input: text("input").notNull(),
  /** new, accepted, in-progress or delivered. */
  status: text("status").notNull().default("new"),
  acceptedBy: text("accepted_by"),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  /** When the customer was last told of a reply, so one reply is one mail. */
  notifiedAt: timestamp("notified_at", { withTimezone: true }),
  /** Set when the files were deleted after their time ran out. */
  filesRemovedAt: timestamp("files_removed_at", { withTimezone: true }),
});

const caseRef = () =>
  text("case_id")
    .notNull()
    .references(() => helpCases.id, { onDelete: "cascade" });

export const helpMessages = pgTable("help_messages", {
  id: text("id").primaryKey(),
  /** Keeps the order of messages written in the same millisecond. */
  seq: serial("seq").notNull(),
  caseId: caseRef(),
  /** "customer" or "expert". */
  author: text("author").notNull(),
  /** The expert's address; empty for the customer. Never sent to a customer. */
  authorName: text("author_name").notNull().default(""),
  body: text("body").notNull(),
  createdAt: at("created_at"),
});

export const helpFiles = pgTable("help_files", {
  id: text("id").primaryKey(),
  seq: serial("seq").notNull(),
  caseId: caseRef(),
  /** "customer" or "expert". */
  uploadedBy: text("uploaded_by").notNull(),
  /** The expert's address; empty for the customer. Never sent to a customer. */
  uploader: text("uploader").notNull().default(""),
  name: text("name").notNull(),
  /** "pdf" or "docx", from the bytes. */
  kind: text("kind").notNull(),
  bytes: integer("bytes").notNull(),
  /** The file, base64 encoded. */
  data: text("data").notNull(),
  createdAt: at("created_at"),
});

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
