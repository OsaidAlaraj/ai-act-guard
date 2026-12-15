// Drizzle schema. Every change ships with a migration (`drizzle-kit generate`).
import type { TestCase } from "@aag/engine";
import { boolean, jsonb, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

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
