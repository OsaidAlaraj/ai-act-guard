// The plain public pages of the Brightline design, driven in the built app: privacy and terms,
// the page that is not there, what is new, the design system page, and the contact form.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { findBannedWording } from "../packages/engine/src/index";

/** The audit judges the settled page, and the wording rule covers everything a visitor can read. */
const clean = async (page: Page) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  expect(findBannedWording(await page.locator("body").innerText())).toEqual([]);
};

const TITLES = [
  ["/privacy", /^Privacy and policy · /],
  ["/terms", /^Terms of use · /],
  ["/changelog", /^What is new · /],
  ["/keel", /^Design system · /],
  ["/no-such-page", /^Page not found · /],
] as const;

for (const [path, title] of TITLES) {
  test(`${path} has its own title, one heading, a skip link and no axe violations`, async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page).toHaveTitle(title);
    await expect(page.locator("h1")).toHaveCount(1);
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
    await clean(page);
  });
}

for (const path of ["/privacy", "/terms"]) {
  test(`${path}: every part is in the contents list and the list leads to it`, async ({ page }) => {
    await page.goto(path);
    const list = page.getByRole("navigation", { name: "On this page" });
    // The parts are the page's own sections (derived, not listed): one link per section heading.
    const headings = await page.locator(".prose-body section[id] > h2").allInnerTexts();
    expect(headings.length).toBeGreaterThan(3);
    expect(await list.getByRole("link").allInnerTexts()).toEqual(headings);
    const last = list.getByRole("link").last();
    await last.click();
    await expect(page).toHaveURL(new RegExp(`#${(await last.getAttribute("href"))!.slice(1)}$`));
    // The list marks the part being read: the last one at the end of the page.
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    await expect(list.locator("[aria-current=true]")).toHaveText(headings.at(-1)!);
  });

  test(`${path}: links on to the other policy page, with a target of at least 24 px`, async ({
    page,
  }) => {
    await page.goto(path);
    const next = page.locator(".prose-next a");
    const box = (await next.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(24);
    for (const link of await list(page)) {
      const b = (await link.boundingBox())!;
      expect(b.height, await link.innerText()).toBeGreaterThanOrEqual(24);
    }
    await next.click();
    await expect(page).toHaveURL(path === "/privacy" ? /\/terms$/ : /\/privacy$/);
  });
}
const list = (page: Page) =>
  page.getByRole("navigation", { name: "On this page" }).getByRole("link").all();

test("the controller is named only after the owner has filled it in", async ({ page }) => {
  // Nothing is saved in the fresh test database, so no company is claimed.
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "The company" })).toHaveCount(0);
  await expect(page.getByText("A lawyer will review this text")).toHaveCount(0);
});

test("an address that is not there answers 404 and says so, with a way on", async ({ page }) => {
  const reply = await page.goto("/no-such-page");
  expect(reply!.status()).toBe(404);
  await expect(
    page.getByRole("heading", { level: 1, name: "This page does not exist" }),
  ).toBeVisible();
  await expect(page.locator(".lost-code")).toContainText("404");
  await page.getByRole("link", { name: "Go to the front page" }).click();
  await expect(page).toHaveURL(/localhost:\d+\/$/);
});

test("what is new lists the changes, newest first, and marks its place in the bar", async ({
  page,
}) => {
  await page.goto("/changelog");
  const dates = await page.locator(".news time").allInnerTexts();
  expect(dates.length).toBeGreaterThan(2);
  const parsed = dates.map((d) => Date.parse(`${d} UTC`));
  expect(parsed.every((t) => !Number.isNaN(t))).toBe(true);
  expect(parsed).toEqual([...parsed].sort((a, b) => b - a));
  await expect(
    page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "What is new" }),
  ).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "Check a tool with today’s version" }).click();
  await expect(page).toHaveURL(/\/check$/);
});

test("the design system page is kept out of search engines and shows the engine's own rings", async ({
  page,
  request,
}) => {
  await page.goto("/keel");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain("/keel");
  // The ring shows how many rules apply; choosing another tool changes it.
  const count = page.locator(".spec-ring .dial b");
  const before = await count.innerText();
  expect(Number(before)).toBeGreaterThanOrEqual(0);
  const marks = async () => page.locator(".spec-ring .ring g").count();
  expect(await marks()).toBe(47);
  await page.getByLabel("Support chatbot").check();
  await expect(count).not.toHaveText(before);
  // A dialog opens on press and closes on Escape, with focus back on its button.
  const open = page.getByRole("button", { name: "Open a dialog" });
  await open.click();
  await expect(page.getByRole("dialog", { name: "A question first" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(open).toBeFocused();
});

test("the contact form names what is wrong, sends the message and thanks the sender", async ({
  page,
}) => {
  await page.goto("/#contact");
  const form = page.locator("#contact form");
  await form.getByRole("button", { name: "Send message" }).click();
  // Nothing is sent; each empty field says what to do, and focus goes to the first.
  await expect(form.getByText("Enter your name.")).toBeVisible();
  await expect(form.getByText("Write a message.")).toBeVisible();
  await expect(form.getByLabel(/name/i).first()).toBeFocused();
  await form.getByLabel(/name/i).first().fill("Test Person");
  await form.getByLabel(/email/i).first().fill("test@company.example");
  await form.locator("textarea").fill("An invented question about one tool.");
  await form.getByRole("button", { name: "Send message" }).click();
  const thanks = page.getByRole("heading", { name: "Thank you, Test Person." });
  await expect(thanks).toBeFocused();
  await expect(page.getByText("test@company.example")).toBeVisible();
  await expect(page.getByText("An invented question about one tool.")).toBeVisible();
});

test("the contact form says plainly when the message could not be sent", async ({ page }) => {
  await page.route("**/api/contact", (route) => route.fulfill({ status: 500 }));
  await page.goto("/#contact");
  const form = page.locator("#contact form");
  await form.getByLabel(/name/i).first().fill("Test Person");
  await form.getByLabel(/email/i).first().fill("test@company.example");
  await form.locator("textarea").fill("An invented question about one tool.");
  await form.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "could not be sent" })).toBeVisible();
  await expect(form).toBeVisible();
});

test("the bar fits every width: links where they fit, the Menu button where they do not", async ({
  page,
}) => {
  await page.goto("/privacy");
  for (const width of [320, 375, 700, 768, 960, 1024, 1100, 1280, 1440, 1600]) {
    await page.setViewportSize({ width, height: 800 });
    const found = await page.evaluate(() => {
      const bar = document.querySelector(".bar-in")!;
      const items = [...bar.querySelectorAll<HTMLElement>("a, button")].filter((e) =>
        e.checkVisibility(),
      );
      return {
        outside: items
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return r.left < 0 || r.right > document.documentElement.clientWidth;
          })
          .map((e) => e.textContent!.trim()),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        links: document.querySelector(".bar-links")!.checkVisibility(),
        menu: document.querySelector(".bar-menu")!.checkVisibility(),
      };
    });
    expect(found.outside, `outside at ${width}`).toEqual([]);
    expect(found.overflow, `overflow at ${width}`).toBe(0);
    expect(found.links, `links or menu at ${width}`).toBe(!found.menu);
  }
  // The menu is a dialog with the same places, and Escape shuts it and returns focus.
  await page.setViewportSize({ width: 375, height: 800 });
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await menu.click();
  const dialog = page.getByRole("dialog", { name: "Menu" });
  await expect(dialog.getByRole("link", { name: "What is new" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(menu).toBeFocused();
});
