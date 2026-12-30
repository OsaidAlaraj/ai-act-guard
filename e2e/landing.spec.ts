import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { homeSamples } from "../apps/web/src/server/home-samples";
import { findBannedWording } from "../packages/engine/src/index";

const checked = async (page: import("@playwright/test").Page) => {
  // The audit judges the settled page: motion is off, so nothing is caught half faded.
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  expect(findBannedWording(await page.locator("body").innerText())).toEqual([]);
};

test("the front page is one page of sections, with a way to the tool and a way to sign in", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Which EU AI Act rules apply to the AI tool you use?",
    }),
  ).toBeVisible();
  const bar = page.getByRole("navigation", { name: "Sections", exact: true });
  // Every link in the bar leads to a section that is on the page (derived, not listed).
  const targets = await bar
    .getByRole("link")
    .evaluateAll((links) => links.map((a) => (a as HTMLAnchorElement).getAttribute("href")!));
  expect(targets.length).toBeGreaterThan(4);
  for (const href of targets.filter((h) => h.startsWith("#"))) {
    await expect(page.locator(href), href).toHaveCount(1);
  }
  await checked(page);
  // Nothing claims a time the product has not measured.
  expect(await page.locator("body").innerText()).not.toMatch(/30 minutes/);

  // The sample report is the tool's own PDF.
  const pdf = await page.request.get("/sample-report.pdf");
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");

  await page.getByRole("link", { name: "Expert sign in" }).first().click();
  await expect(page).toHaveURL(/\/expert\/sign-in$/);
  await page.goto("/");
  await page.getByRole("link", { name: "Check your tool" }).first().click();
  await expect(page).toHaveURL(/\/check$/);
  await expect(page.getByRole("button", { name: "Check this tool" })).toBeVisible();
});

test("the front page fits a phone without sideways scrolling, with its menu in reach", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const wide = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(wide).toBe(false);
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
});

test("at 320px the menu button is whole, and Escape shuts the menu", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  const button = page.getByRole("button", { name: "Menu", exact: true });
  const box = (await button.boundingBox())!;
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  await button.click();
  const menu = page.getByRole("dialog", { name: "Menu" });
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(button).toBeFocused();
});

test("the steps move on by themselves, can be held, and stay still for a visitor who asks for less motion", async ({
  browser,
}) => {
  const openStep = (page: import("@playwright/test").Page) =>
    page
      .locator(".kh-tabs button[aria-expanded]")
      .evaluateAll((buttons) =>
        buttons.findIndex((b) => b.getAttribute("aria-expanded") === "true"),
      );
  const moving = await browser.newPage({
    reducedMotion: "no-preference",
    viewport: { width: 1440, height: 900 },
  });
  await moving.goto("/");
  await moving.locator(".kh-tabs").scrollIntoViewIfNeeded();
  await moving.mouse.move(2, 2);
  await expect.poll(() => openStep(moving), { timeout: 12_000 }).toBe(1);
  await moving.getByRole("button", { name: "Pause the steps" }).click();
  await moving.mouse.move(2, 2);
  await moving.evaluate(() => (document.activeElement as HTMLElement).blur());
  const held = await openStep(moving);
  await moving.waitForTimeout(7_000);
  expect(await openStep(moving)).toBe(held);
  await moving.close();

  const still = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 1440, height: 900 },
  });
  await still.goto("/");
  await still.locator(".kh-tabs").scrollIntoViewIfNeeded();
  await expect(still.getByRole("button", { name: "Pause the steps" })).toBeHidden();
  await still.waitForTimeout(7_000);
  expect(await openStep(still)).toBe(0);
  // Each step's picture is one press away.
  await still.getByRole("button", { name: /Get your report/ }).click();
  await expect(still.getByRole("heading", { level: 4, name: /^To do: \d+ steps/ })).toBeVisible();
  await expect(still.getByText("Paste a link to the tool.", { exact: true })).toBeHidden();
  await still.close();
});

test("agents can read the site: structured data, a plain-text summary and crawl rules", async ({
  page,
}) => {
  await page.goto("/");
  const graph = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}",
  )["@graph"];
  expect(graph.map((n: { "@type": string }) => n["@type"])).toEqual(["WebApplication", "FAQPage"]);
  // Every question the page shows is in the data (derived from the page, not listed).
  const shown = await page.locator(".kh-qa h3").allInnerTexts();
  expect(shown.length).toBeGreaterThan(3);
  for (const q of shown) expect(JSON.stringify(graph[1])).toContain(q.trim());
  await expect(page.locator("h1")).toHaveCount(1);
  expect(await page.title()).toMatch(/EU AI Act/);
  expect(
    (await page.locator('meta[name="description"]').getAttribute("content"))!.length,
  ).toBeGreaterThan(130);

  const llms = await page.request.get("/llms.txt");
  expect(llms.headers()["content-type"]).toContain("text/plain");
  const text = await llms.text();
  expect(text).toMatch(/^# Keel\n/);
  expect(findBannedWording(text)).toEqual([]);
  const robots = await (await page.request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /expert");
});

test("moving between sections leaves one press of Back to leave the page", async ({ page }) => {
  await page.goto("/privacy");
  await page.goto("/");
  const links = page.getByRole("navigation", { name: "Main" }).locator('a[href^="/#"]');
  const names = await links.allInnerTexts();
  for (const name of names) {
    await links.filter({ hasText: name }).click();
    await expect(page).toHaveURL(/#/);
  }
  await page.getByRole("link", { name: "Expert sign in" }).first().click();
  await expect(page).toHaveURL(/\/expert\/sign-in$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/#/);
  await page.goBack();
  await expect(page).toHaveURL(/\/privacy$/);
});

test("the logo leads to the front page from every public page", async ({ page }) => {
  for (const path of ["/privacy", "/check", "/expert/sign-in", "/no-such-page"]) {
    await page.goto(path);
    await page.getByRole("link", { name: "Keel, front page" }).first().click();
    await expect(page).toHaveURL(/localhost:\d+\/$/);
  }
});

test("on a phone the start screen has the link field first and does not scroll sideways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/check");
  // The form is replaced once the page script has run; measure after that.
  await expect(page.getByRole("button", { name: "Check this tool" })).toBeEnabled();
  const link = page.getByLabel("Link to the tool page");
  await expect(link).toBeVisible();
  const tool = page.getByLabel("Tool name");
  expect((await link.boundingBox())!.y).toBeLessThan((await tool.boundingBox())!.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test("the sample windows show only what a real report shows", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const { heroVerdicts, story } = homeSamples();
  const count = (v: string) => heroVerdicts.filter((x) => x === v).length;
  // The counts are the engine's own, for the rules of a whole report.
  await expect(page.locator(".kh-sample .keel-tally-counts")).toHaveText(
    new RegExp(`^${count("applies")}\\D+${count("cannot-tell")}\\D+${count("does-not-apply")}\\D`),
  );
  await page.getByRole("button", { name: /Confirm short answers/ }).click();
  await expect(page.getByRole("heading", { level: 4, name: story.headline })).toBeVisible();
  // The to-do list has the report's lanes and steps: no board, owners or progress.
  const lanes = [...new Set(story.tasks.map((t) => t.lane))];
  expect(await page.locator(".kh-board h4").allTextContents()).toEqual(
    ["Now", "Next 12 months", "Later"].filter((l) => lanes.includes(l as never)),
  );
  await expect(page.locator(".kh-board .keel-task")).toHaveCount(story.tasks.length);
  expect((await page.locator(".kh-tabs").textContent())!).not.toMatch(
    /In progress|\bDone\b|Owner:|days ago|This month|Next round/i,
  );
});
