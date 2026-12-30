// The to-do tracker of a saved report: add, edit, mark done, overdue, and another account's wall.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { FULL_SCENARIOS, findBannedWording, runFull } from "../packages/engine/src/index";
import { answerAll, begin } from "./answering";

// Stays automatic, so no expert case is left behind for the expert tests.
const QUIET = FULL_SCENARIOS.find((s) => runFull(s.facts).result.review.level === "automatic")!;

/** A signed-in account holding one saved report, made the way a customer makes it. */
async function accountWithReport(page: Page, who: string) {
  const email = `${who}-${Date.now()}@example.test`;
  await page.goto("/check");
  await begin(page);
  await answerAll(page, QUIET.facts);
  await page.getByRole("button", { name: "Looks right, show my result" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/rules apply to/);
  await page.getByRole("button", { name: "Save to my account" }).click();
  await page.getByLabel("Your email, to open your reports later").fill(email);
  await page.getByRole("button", { name: "Save to my account" }).click();
  await expect(page.locator(".keep").filter({ hasText: "We sent a sign-in link" })).toBeVisible();
  const mail = await page.request.get(`/api/account/test-mail?to=${encodeURIComponent(email)}`);
  const link = /http:\/\/localhost:\d+\/account\/open\?token=\S+/.exec(
    ((await mail.json()) as { text: string }).text,
  )![0];
  await page.goto(link);
  await page.getByRole("button", { name: "Open my saved reports" }).click();
  await expect(page.getByText(`Signed in as ${email}`)).toBeAttached();
}

async function openTracker(page: Page) {
  await page.goto("/account");
  await page.getByRole("link", { name: /^To-do tracker for/ }).click();
  await expect(page.getByRole("heading", { name: /^To do for / })).toBeVisible();
}

/** No axe violations and no banned wording on what is shown. */
async function accessible(page: Page) {
  await page.waitForTimeout(1200);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  expect(findBannedWording(await page.locator("body").innerText())).toEqual([]);
}

/** The nth to-do, opened: they are folded until asked for. */
async function item(page: Page, n: number) {
  const one = page.locator("li.todo").nth(n);
  const head = one.getByRole("button", { expanded: false }).first();
  if (await head.count()) await head.click();
  return one;
}

async function otherAccount(browser: Browser) {
  const context = await browser.newContext({
    baseURL: `http://localhost:${process.env.E2E_PORT ?? "3100"}`,
  });
  const page = await context.newPage();
  await accountWithReport(page, "bob");
  return { context, page };
}

test("add, edit, mark done and see what is overdue", async ({ page }) => {
  test.setTimeout(90_000);
  await accountWithReport(page, "ada");
  await openTracker(page);
  await expect(page.getByText("Support Assistant at Northstar Support Ltd")).toBeVisible();
  const total = await page.locator("li.todo").count();
  expect(total).toBeGreaterThan(0);
  await expect(
    page
      .getByRole("status")
      .filter({ hasText: `0 of ${total} done, 0 in progress, ${total} open` }),
  ).toBeVisible();
  const first = await item(page, 0);

  // Add owner, a past due date, a status and a note.
  await first.getByLabel("Owner").fill("Ada Lovelace");
  await first.getByLabel("Due date").fill("2020-01-15");
  await first.locator("label").filter({ hasText: "In progress" }).click();
  await first.getByLabel("Note").fill("Waiting for the vendor <b>not bold</b>");
  await first.getByRole("button", { name: "Save" }).click();
  await expect(first.getByText("Saved.")).toBeVisible();
  // Late is said in words, with the day.
  await expect(first.locator("h2")).toContainText("Late: 2020-01-15");
  await expect(page.getByRole("status").filter({ hasText: "1 in progress" })).toContainText(
    "1 late",
  );

  // Desktop and phone width both pass axe, with a late to-do on the page.
  await accessible(page);
  await page.setViewportSize({ width: 375, height: 812 });
  await accessible(page);
  await page.setViewportSize({ width: 1280, height: 720 });

  // It is still there after a reload, and the note is text, not markup.
  await page.reload();
  // Fields are live only once the page has loaded its scripts.
  await page.waitForLoadState("networkidle");
  const again = await item(page, 0);
  await expect(again.getByLabel("Owner")).toHaveValue("Ada Lovelace");
  await expect(again.getByLabel("Note")).toHaveValue("Waiting for the vendor <b>not bold</b>");
  await expect(again.locator("b b")).toHaveCount(0);
  await expect(again.locator("h2")).toContainText("Late: 2020-01-15");

  // Saving by keyboard keeps focus on the Save button, and saving nothing new says so.
  await again.getByRole("button", { name: "Save" }).focus();
  await page.keyboard.press("Enter");
  await expect(again.getByText("Nothing new to save.")).toBeVisible();
  await expect(again.getByRole("button", { name: "Save" })).toBeFocused();

  // Edit, then mark done: no longer overdue.
  await again.getByLabel("Owner").fill("Grace");
  await again.getByRole("button", { name: "Save" }).click();
  await expect(again.getByText("Saved.")).toBeVisible();
  await again.locator("label").filter({ hasText: "Done" }).click();
  await first.getByRole("button", { name: "Save" }).click();
  await expect(first.getByText("Saved.")).toBeVisible();
  await expect(first.getByRole("button", { name: "Save" })).toBeFocused();
  await expect(first.getByText(/Overdue since/)).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: "1 of" })).not.toContainText("late");
});

test("another account cannot read or change it", async ({ page, browser }) => {
  test.setTimeout(120_000);
  await accountWithReport(page, "ada");
  await openTracker(page);
  const reportId = decodeURIComponent(new URL(page.url()).pathname.split("/").pop()!);
  const first = await item(page, 0);
  await first.getByLabel("Owner").fill("Ada Lovelace");
  await first.getByRole("button", { name: "Save" }).click();
  await expect(first.getByText("Saved.")).toBeVisible();
  const list = (await (await page.request.get(`/api/account/todos?report=${reportId}`)).json()) as {
    tasks: { key: string }[];
  };
  const key = list.tasks[0]!.key;

  const bob = await otherAccount(browser);
  const read = await bob.page.request.get(`/api/account/todos?report=${reportId}`);
  expect(read.status()).toBe(404);
  const write = await bob.page.request.put("/api/account/todos", {
    data: { report: reportId, key, status: "done", owner: "Eve" },
  });
  expect(write.status()).toBe(404);
  const view = await bob.page.goto(`/account/report/${reportId}`);
  expect(view?.status()).toBe(404);
  // Without signing in there is nothing either.
  const stranger = await browser.newContext({
    baseURL: `http://localhost:${process.env.E2E_PORT ?? "3100"}`,
  });
  expect((await stranger.request.get(`/api/account/todos?report=${reportId}`)).status()).toBe(401);
  expect(
    (
      await stranger.request.put("/api/account/todos", { data: { report: reportId, key } })
    ).status(),
  ).toBe(401);
  await stranger.close();
  await bob.context.close();

  // Ada's note is untouched.
  await page.reload();
  await expect((await item(page, 0)).getByLabel("Owner")).toHaveValue("Ada Lovelace");
});

test("a malformed body gets 400, not a server error", async ({ page }) => {
  await accountWithReport(page, "ada");
  for (const body of ["null", "[]", "{", "\u0000"]) {
    const res = await page.request.put("/api/account/todos", {
      headers: { "content-type": "application/json" },
      data: body,
    });
    expect(res.status(), JSON.stringify(body)).toBe(400);
  }
});
