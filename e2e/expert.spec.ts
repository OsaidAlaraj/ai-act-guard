import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  findBannedWording,
  FULL_SCENARIOS,
  parseTestCase,
  runFull,
} from "../packages/engine/src/index";
import { answerAll, begin } from "./answering";

// Invented values that match playwright.config's webServer environment.
const EMAIL = "expert@example.test";
const PASSWORD = "test-password-123";
const INVITE = "test-invite-code";

/** A hiring provider: always goes to a lawyer. */
const H2 = FULL_SCENARIOS.find((s) => s.id === "H2")!;

test.describe.configure({ mode: "serial" });

async function accessible(page: Page) {
  await page.waitForTimeout(1500);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  expect(findBannedWording(await page.locator("body").innerText())).toEqual([]);
}

async function signIn(page: Page, code?: string) {
  await page.goto("/expert/sign-in");
  if (code) await page.getByRole("button", { name: /First time here/ }).click();
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  if (code) await page.getByLabel("Invite code").fill(code);
  await page.getByRole("button", { name: code ? "Create account" : "Sign in" }).click();
}

test("expert pages and sign-up are closed to strangers", async ({ page, request }) => {
  for (const path of ["/expert", "/expert/anything"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/expert\/sign-in$/);
  }
  const join = (email: string, code: string) =>
    request.post("/api/auth/sign-up/email", {
      headers: { "x-invite-code": code, origin: "http://localhost:3100" },
      data: { email, password: PASSWORD, name: email },
    });
  expect((await join(EMAIL, "wrong-invite-code")).status()).toBe(403);
  expect((await join("stranger@example.test", INVITE)).status()).toBe(403);
});

test("an escalated result reaches the queue, and the expert's answer is kept", async ({
  page,
  browser,
}) => {
  const customer = await (await browser.newContext()).newPage();
  await customer.goto("/");
  await begin(customer, "TalentCo", "TalentRank");
  await answerAll(customer, H2.facts);
  await customer.getByRole("button", { name: "Looks right, show my result" }).click();
  await expect(customer.getByText("Sent to an expert", { exact: false })).toBeVisible();

  await signIn(page, INVITE);
  await expect(page).toHaveURL(/\/expert$/);
  await accessible(page);
  await page.getByRole("link", { name: /TalentRank · TalentCo/ }).click();
  await expect(page.getByRole("heading", { name: "Reasoning, step by step" })).toBeVisible();
  await accessible(page);
  await page.getByLabel("Expected role").selectOption("provider");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(`Saved by ${EMAIL}`, { exact: false })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Expected role")).toHaveValue("provider");

  // The model here is a stand-in that cannot describe; the case still works without it.
  await page.context().clearCookies();
  await page.reload();
  await expect(page).toHaveURL(/\/expert\/sign-in$/);
  await signIn(page);
  await expect(page).toHaveURL(/\/expert$/);
});

test("an expert writes a test case and the runner can download it", async ({ page, request }) => {
  expect((await request.get("/expert/export")).status()).toBe(404);
  await signIn(page);
  await expect(page).toHaveURL(/\/expert$/);
  await page.getByRole("link", { name: "Test cases", exact: true }).click();
  await accessible(page);
  await page.getByRole("link", { name: "Write a test case" }).click();
  await page.getByLabel("Title").fill("Invented chatbot");
  await page.getByRole("button", { name: "Save test case" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "a description" })).toBeVisible();
  await expect(page.getByLabel("Title")).toHaveValue("Invented chatbot");

  await page.getByLabel("Invented description").fill("An invented shop chatbot.");
  await page.getByLabel("Expected role").selectOption("deployer");
  await accessible(page);
  await page.getByRole("button", { name: "Save test case" }).click();
  await expect(page.getByRole("status")).toHaveText("Saved.");
  await expect(page.getByLabel("Expected role")).toHaveValue("deployer");

  const file = await page.request.get("/expert/export");
  const cases = (await file.json()).map(parseTestCase);
  expect(cases.map((c: { title: string }) => c.title)).toContain("Invented chatbot");
  // The correction above has no page or description to read, so it is left out.
  expect(cases.some((c: { id: string }) => c.id.startsWith("correction-"))).toBe(false);
  expect(await file.text()).not.toContain("TalentCo");
});

test("the menu reaches every expert page, and each page tells the expert where things stand", async ({
  page,
}) => {
  await signIn(page);
  await expect(page).toHaveURL(/\/expert$/);
  const menu = page.getByRole("navigation", { name: "Expert console" });
  const pages = [
    ["Overview", "Overview"],
    ["Cases", "Cases"],
    ["Assessment log", "Assessment log"],
    ["Test cases", "Test cases"],
    ["Team and system", "Team and system"],
  ] as const;
  for (const [link, heading] of pages) {
    await menu.getByRole("link", { name: new RegExp(`^${link}`) }).click();
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(menu.getByRole("link", { name: new RegExp(`^${link}`) })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await accessible(page);
  }

  // The earlier test answered TalentRank's case, so it is answered and nothing is waiting.
  await menu.getByRole("link", { name: /^Cases/ }).click();
  await page
    .getByRole("navigation", { name: "Show" })
    .getByRole("link", { name: "Answered" })
    .click();
  await expect(page.getByRole("row", { name: /TalentRank · TalentCo/ })).toContainText("Answered");
  await page
    .getByRole("navigation", { name: "Show" })
    .getByRole("link", { name: "Waiting" })
    .click();
  await expect(page.getByText("No cases match")).toBeVisible();

  // A case opened from the list keeps "Cases" lit in the menu and leads back to the list.
  await page.getByRole("navigation", { name: "Show" }).getByRole("link", { name: "All" }).click();
  await page.getByRole("link", { name: /TalentRank · TalentCo/ }).click();
  await expect(menu.getByRole("link", { name: /^Cases/ })).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "← All cases" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Cases" })).toBeVisible();

  await menu.getByRole("link", { name: "Team and system" }).click();
  await expect(page.getByRole("row", { name: new RegExp(EMAIL) })).toContainText("Created");
});

test("every finished assessment is logged, and the expert can open it and download the data", async ({
  page,
  browser,
}) => {
  const quiet = FULL_SCENARIOS.find((s) => runFull(s.facts).result.review.level === "automatic")!;
  const customer = await (await browser.newContext()).newPage();
  await customer.goto("/");
  await begin(customer, "Logco", "LogTool");
  await answerAll(customer, quiet.facts);
  await customer.getByRole("button", { name: "Looks right, show my result" }).click();
  await expect(customer.getByRole("heading", { name: /What applies to LogTool/ })).toBeVisible();
  await expect(customer.getByText("Sent to an expert", { exact: false })).toHaveCount(0);

  // Strangers get nothing from the log or its downloads.
  expect((await page.request.get("/expert/log/export?format=csv")).status()).toBe(404);

  await signIn(page);
  await expect(page).toHaveURL(/\/expert$/);
  await page.goto("/expert/log");
  await expect(page.getByRole("row", { name: /LogTool · Logco/ })).toContainText(
    "No expert needed",
  );
  await accessible(page);

  const csv = await (await page.request.get("/expert/log/export?format=csv")).text();
  expect(csv.split("\r\n")[0]).toContain("company,tool");
  expect(csv).toContain("LogTool,");
  const json = await (await page.request.get("/expert/log/export?format=json")).json();
  expect(json.find((r: { tool: string }) => r.tool === "LogTool").input).toContain("answers");
  // The filter reaches the download: this result needed no expert.
  const sent = await (await page.request.get("/expert/log/export?format=json&level=expert")).json();
  expect(sent.some((r: { tool: string }) => r.tool === "LogTool")).toBe(false);

  await page.getByRole("link", { name: /LogTool · Logco/ }).click();
  await expect(page.getByRole("heading", { name: "Reasoning, step by step" })).toBeVisible();
  await accessible(page);
});
