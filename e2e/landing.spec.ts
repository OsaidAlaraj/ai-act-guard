import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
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
  await expect(page.getByRole("button", { name: "Continue" })).toBeVisible();
});

test("the privacy page says it is a draft, and the contact form refuses an empty message", async ({
  page,
}) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { level: 1, name: "Privacy and policy" })).toBeVisible();
  await expect(page.getByText("A lawyer will review this text")).toBeVisible();
  await checked(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Send message" }).click();
  // The browser's own checks stop an empty form before anything is sent.
  await expect(page.getByText("We have your message")).toHaveCount(0);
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
  await page.getByText("Menu", { exact: true }).click();
  await expect(page.getByRole("navigation", { name: "Sections (menu)" })).toBeVisible();
});

test("the scroll story moves on a wide screen, and shows every finished scene for a visitor who asks for less motion", async ({
  browser,
}) => {
  const scenes = (page: import("@playwright/test").Page) =>
    page.evaluate(() => ({
      live: document.querySelector(".kh-story")!.getAttribute("data-live"),
      // The opacity of each scene as the visitor sees it.
      opacity: [...document.querySelectorAll(".kh-scene")].map((s) =>
        Number(getComputedStyle(s).opacity),
      ),
    }));
  const moving = await browser.newPage({
    reducedMotion: "no-preference",
    viewport: { width: 1440, height: 900 },
  });
  await moving.goto("/");
  await moving.waitForSelector(".kh-story[data-live]");
  const top = await moving.evaluate(
    () => document.querySelector(".kh-story")!.getBoundingClientRect().top + scrollY,
  );
  const span = await moving.evaluate(
    () => document.querySelector(".kh-story")!.clientHeight - innerHeight,
  );
  const at = async (p: number) => {
    await moving.evaluate((y) => window.scrollTo(0, y), top + span * p);
    await moving.waitForTimeout(150);
    return scenes(moving);
  };
  // Each stretch of the scroll shows one scene; going back shows the earlier one again.
  expect((await at(0.15)).opacity.map(Math.round)).toEqual([1, 0, 0]);
  expect((await at(0.5)).opacity.map(Math.round)).toEqual([0, 1, 0]);
  expect((await at(0.95)).opacity.map(Math.round)).toEqual([0, 0, 1]);
  expect((await at(0.15)).opacity.map(Math.round)).toEqual([1, 0, 0]);
  // Nothing on the page waits to be revealed: no element is hidden by a script before it is seen.
  expect(await moving.evaluate(() => document.querySelectorAll(".rv").length)).toBe(0);
  await moving.close();

  const still = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 1440, height: 900 },
  });
  await still.goto("/");
  await still.waitForLoadState("networkidle");
  const s = await scenes(still);
  expect(s.live).toBeNull();
  expect(s.opacity).toEqual([1, 1, 1]);
  await expect(
    still.getByRole("heading", { level: 3, name: /Paste a link to the tool/ }),
  ).toBeVisible();
  await expect(
    still.getByRole("heading", { level: 3, name: /rules apply to ScreenWise/ }),
  ).toBeVisible();
  await expect(still.getByRole("heading", { level: 3, name: /Four things to do/ })).toBeVisible();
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
  const links = page.getByRole("navigation", { name: "Sections" }).getByRole("link");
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

test("on a phone the search field stays put from step to step", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/check");
  const field = page.locator("#entry-field");
  const top = async () => (await field.boundingBox())!.y;
  await page.waitForTimeout(2000);
  const first = await top();
  await field.fill("Reply bot");
  await field.press("Enter");
  await expect(page.getByRole("heading", { name: "Who is checking it?" })).toBeVisible();
  expect(Math.abs((await top()) - first)).toBeLessThan(2);
  await field.fill("Northwind");
  await field.press("Enter");
  await expect(page.getByRole("heading", { name: /Anything to read/ })).toBeVisible();
  expect(Math.abs((await top()) - first)).toBeLessThan(2);
});
