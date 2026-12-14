import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  findBannedWording,
  FULL_FACTS,
  FULL_SCENARIOS,
  runFull,
} from "../packages/engine/src/index";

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
  await customer.getByLabel("Company name").fill("TalentCo");
  await customer.getByLabel("Tool name").fill("TalentRank");
  await customer.getByRole("button", { name: "Start" }).click();
  const form = customer.locator("form:not([inert]):has(fieldset)");
  for (let i = 0; i < runFull(H2.facts).questionsAsked.length; i += 1) {
    const question = await form.getByRole("heading", { level: 1 }).innerText();
    const fact = FULL_FACTS.find((f) => f.question === question)!;
    await form.locator(`input[value="${H2.facts[fact.id]}"]`).check();
    await form.getByRole("button", { name: "Continue" }).click();
    await expect(customer.getByRole("heading", { level: 1, name: question })).toHaveCount(0);
  }
  await customer.getByRole("button", { name: "Looks right, show my result" }).click();
  await expect(customer.getByText("Sent to an expert", { exact: false })).toBeVisible();

  await signIn(page, INVITE);
  await expect(page).toHaveURL(/\/expert$/);
  await accessible(page);
  await page.getByRole("link", { name: /TalentRank · TalentCo/ }).click();
  await expect(page.getByRole("heading", { name: "Reasoning, step by step" })).toBeVisible();
  await accessible(page);
  await page.getByLabel("Expected role").fill("Provider");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(`Saved by ${EMAIL}`, { exact: false })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Expected role")).toHaveValue("Provider");

  // The model here is a stand-in that cannot describe; the case still works without it.
  await page.context().clearCookies();
  await page.reload();
  await expect(page).toHaveURL(/\/expert\/sign-in$/);
  await signIn(page);
  await expect(page).toHaveURL(/\/expert$/);
});
