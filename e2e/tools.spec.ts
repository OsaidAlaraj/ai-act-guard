// The company tools list: add tools, see them in one overview, re-check into the same tool,
// remove, and another account sees none of it.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { FULL_SCENARIOS, findBannedWording, runFull } from "../packages/engine/src/index";
import { answerAll, begin } from "./answering";

// A finished check that goes to an expert opens a case, so these use scenarios that stay automatic.
const QUIET = FULL_SCENARIOS.filter((s) => runFull(s.facts).result.review.level === "automatic");
const FIRST = QUIET[0]!;

/** An account of this address, signed in: a first save makes it, the emailed link proves it. */
async function signInAs(page: Page, email: string) {
  const saved = await page.request.post("/api/account/save", {
    data: {
      started: true,
      company: "Northstar Support Ltd",
      tool: "Older Tool",
      order: runFull(FIRST.facts).questionsAsked,
      answers: FIRST.facts,
      email,
    },
  });
  expect(saved.ok()).toBe(true);
  const mail = await page.request.get(`/api/account/test-mail?to=${encodeURIComponent(email)}`);
  const link = /http:\/\/localhost:\d+\/account\/open\?token=\S+/.exec(
    ((await mail.json()) as { text: string }).text,
  )![0];
  await page.goto(link);
  await page.getByRole("button", { name: "Open my saved reports" }).click();
  // On a phone the address sits behind the menu, so it is in the page without being on screen.
  await expect(page.getByRole("heading", { name: "Your saved reports" })).toBeVisible();
  await expect(page.getByText("Indicative assessments, not legal advice")).toBeVisible();
  await expect(page.getByRole("button", { name: "Send me a link" })).toHaveCount(0);
}

/** The check of one tool, from its first screen to the saved report. */
async function checkAndSave(page: Page, tool: string, facts = FIRST.facts) {
  await begin(page, "Northstar Support Ltd", tool);
  await answerAll(page, facts);
  await page.getByRole("button", { name: "Looks right, show my result" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/rules apply to/);
  await page.getByRole("button", { name: "Save this report" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Saved to your account." }),
  ).toBeVisible();
}

async function addTool(page: Page, name: string, source = "") {
  await page.getByRole("form", { name: "Add a tool" }).getByLabel("Tool name").fill(name);
  if (source) await page.getByLabel("Link or short description").fill(source);
  await page.getByRole("button", { name: "Add and check this tool" }).click();
  await expect(page).toHaveURL(/\/check$/);
}

async function clean(page: Page) {
  // Blocks fade in as a page opens; colours are only true once they have settled.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  expect(findBannedWording(await page.locator("body").innerText())).toEqual([]);
}

async function otherAccount(browser: Browser, email: string) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await signInAs(page, email);
  return { context, page };
}

test("two tools in one overview, a re-check is history, remove keeps the report, no one else sees them", async ({
  page,
  browser,
}) => {
  test.setTimeout(240_000);
  const stamp = Date.now();
  await signInAs(page, `tools-a-${stamp}@example.test`);
  await page.goto("/account/tools");
  await expect(page.getByRole("heading", { name: "Your tools", level: 1 })).toBeVisible();
  await expect(page.getByText("You have no tools on your list yet.")).toBeVisible();
  // The report saved while signing up is in no tool.
  await expect(page.getByText("1 saved report is not in a tool.")).toBeVisible();

  // Tool one: added, checked, and the saved report joins it (the check's own tool name differs on purpose).
  await addTool(page, "Screener");
  await expect(page.getByLabel("Tool name")).toHaveValue("Screener");
  await checkAndSave(page, "Screener");
  // Tool two, with a different result when the engine has one.
  const other =
    QUIET.find(
      (s) =>
        JSON.stringify(runFull(s.facts).result) !== JSON.stringify(runFull(FIRST.facts).result),
    ) ?? FIRST;
  await page.goto("/account/tools");
  await addTool(page, "Ranker");
  await checkAndSave(page, "Ranker", other.facts);

  await page.goto("/account/tools");
  const glance = page.getByRole("group", { name: "Your tools at a glance" });
  await expect(glance).toContainText("2 tools");
  const cards = page.locator("li.keel-tool");
  await expect(cards).toHaveCount(2);
  for (const name of ["Screener", "Ranker"]) {
    const card = cards.filter({ has: page.getByRole("heading", { name, exact: true }) });
    await expect(card).toContainText(/Applies|Can’t tell yet|Doesn’t apply/);
    await expect(card).toContainText("1 check");
  }

  // A re-check is the same tool with one more check in its history.
  await page.getByRole("button", { name: "Check again, Screener" }).click();
  await expect(page.getByLabel("Tool name")).toHaveValue("Screener");
  await expect(page.getByLabel("Company name")).toHaveValue("Northstar Support Ltd");
  await checkAndSave(page, "Screener");
  await page.goto("/account/tools");
  await expect(cards).toHaveCount(2);
  const screener = cards.filter({
    has: page.getByRole("heading", { name: "Screener", exact: true }),
  });
  await expect(screener).toContainText("2 checks");
  await screener.getByText("History of Screener").click();
  await expect(screener.locator(".keel-tool-history li")).toHaveCount(2);

  // Two tools may share a name: the report goes to the one the check was started for, not the
  // oldest of that name.
  await page.request.post("/api/account/tools", { data: { name: "Twin" } });
  await page.goto("/account/tools");
  await addTool(page, "Twin");
  await checkAndSave(page, "Twin");
  await page.goto("/account/tools");
  const twins = cards.filter({ has: page.getByRole("heading", { name: "Twin", exact: true }) });
  await expect(twins).toHaveCount(2);
  await expect(twins.filter({ hasText: "1 check" })).toHaveCount(1);
  await expect(twins.filter({ hasText: "Not checked yet" })).toHaveCount(1);

  // A description is carried into the check's own field.
  await addTool(page, "Notes helper", "Summarises meeting notes for our staff.");
  await expect(page.getByLabel("What does the tool do?")).toHaveValue(
    "Summarises meeting notes for our staff.",
  );
  await page.goto("/account/tools");
  await expect(page.locator("li.keel-tool").filter({ hasText: "Notes helper" })).toContainText(
    "Not checked yet",
  );
  await clean(page);

  // Rename, then remove (it asks first and keeps the reports).
  await page.getByRole("button", { name: "Rename Screener" }).click();
  await page.locator("dialog[open]").getByLabel("Tool name").fill("Screener v2");
  await page.locator("dialog[open]").getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Screener v2", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Remove Ranker" }).click();
  const dialog = page.locator("dialog[open]");
  await expect(dialog).toContainText("Its 1 saved report stays in your saved reports");
  await clean(page);
  await dialog.getByRole("button", { name: "Keep it" }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Ranker", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Remove Ranker" }).click();
  await dialog.getByRole("button", { name: "Remove tool" }).click();
  await expect(page.getByRole("heading", { name: "Ranker", exact: true })).toHaveCount(0);
  await page.goto("/account");
  await expect(
    page.getByRole("heading", { name: "Ranker at Northstar Support Ltd" }),
  ).toBeVisible();

  // Another account sees none of it and cannot touch it.
  const made = await page.request.post("/api/account/tools", { data: { name: "Mine only" } });
  const { id } = (await made.json()) as { id: string };
  const { context, page: b } = await otherAccount(browser, `tools-b-${stamp}@example.test`);
  await b.goto("/account/tools");
  await expect(b.getByText("You have no tools on your list yet.")).toBeVisible();
  await expect(b.getByText("Screener v2")).toHaveCount(0);
  await expect(b.getByText("Mine only")).toHaveCount(0);
  expect(
    (await b.request.patch(`/api/account/tools/${id}`, { data: { name: "Taken" } })).status(),
  ).toBe(404);
  expect((await b.request.delete(`/api/account/tools/${id}`)).status()).toBe(404);
  // Saving a check into someone else's tool is refused, not filed.
  const stolen = await b.request.post("/api/account/save", {
    data: {
      started: true,
      company: "Other Ltd",
      tool: "Stolen",
      order: runFull(FIRST.facts).questionsAsked,
      answers: FIRST.facts,
      toolId: id,
    },
  });
  expect(stolen.status()).toBe(404);
  await context.close();
  await page.goto("/account/tools");
  await expect(page.getByRole("heading", { name: "Mine only", exact: true })).toBeVisible();

  // Signed out, the list is not shown.
  await page.context().clearCookies();
  await page.goto("/account/tools");
  await expect(page).toHaveURL(/\/account$/);
});

test("the tools page fits a phone and works by keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await signInAs(page, `tools-c-${Date.now()}@example.test`);
  await page.request.post("/api/account/tools", {
    data: {
      name: "A tool with a rather long name to wrap on small screens",
      source: "https://example.test/a/very/long/address/that/must/wrap/somewhere/at/the/edge",
    },
  });
  await page.goto("/account/tools");
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(wide).toBe(false);
  await clean(page);
  // The link text is plain text, never a link.
  await expect(page.locator(".keel-tool-source a")).toHaveCount(0);
  // The remove dialog opens with the keyboard, closes with Escape and gives focus back.
  const remove = page.getByRole("button", { name: /^Remove A tool/ });
  await remove.focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("dialog[open]")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog[open]")).toHaveCount(0);
  await expect(remove).toBeFocused();
});
