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

test("the privacy page shows no draft note, and the contact form refuses an empty message", async ({
  page,
}) => {
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { level: 1, name: "Privacy and policy" })).toBeVisible();
  await expect(page.getByText("A lawyer will review this text")).toHaveCount(0);
  await checked(page);
  await page.goto("/");
  await page.getByRole("button", { name: "Send message" }).click();
  // The browser's own checks stop an empty form before anything is sent.
  await expect(page.getByText("We have your message")).toHaveCount(0);
});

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
  const bar = page.getByRole("navigation", { name: "Main", exact: true });
  // Every in-page link in the bar leads to a section that is on the page (derived, not listed).
  const targets = await bar
    .getByRole("link")
    .evaluateAll((links) => links.map((a) => (a as HTMLAnchorElement).getAttribute("href")!));
  const inPage = targets.filter((h) => h.startsWith("/#")).map((h) => h.slice(1));
  expect(inPage.length).toBeGreaterThan(2);
  for (const href of inPage) await expect(page.locator(href), href).toHaveCount(1);
  await checked(page);
  expect(await page.locator("body").innerText()).not.toMatch(/30 minutes/);

  // The sample report is the tool's own PDF.
  const pdf = await page.request.get("/sample-report.pdf");
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");

  await page.getByRole("link", { name: "Sign in" }).first().click();
  await expect(page).toHaveURL(/\/account$/);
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
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    ),
  ).toBe(false);
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("link", { name: "How it works" }).first()).toBeVisible();
});

test("at 320px the menu button is whole, and Escape shuts the menu", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Menu" });
  const box = (await menu.boundingBox())!;
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  await menu.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(menu).toBeFocused();
});

test("the header stays on one line at every width, and swaps its links for a menu where they cannot fit", async ({
  page,
}) => {
  await page.goto("/");
  for (const width of [
    320, 375, 480, 700, 768, 881, 960, 1024, 1100, 1101, 1180, 1200, 1280, 1440, 1600,
  ]) {
    await page.setViewportSize({ width, height: 800 });
    const found = await page.evaluate(() => {
      const bar = document.querySelector("header.bar")!;
      const items = [...bar.querySelectorAll<HTMLElement>("a, button")].filter((e) =>
        e.checkVisibility(),
      );
      // A wrapped label has its words on more than one line; only the text is measured.
      const wrapped = items.filter((e) => {
        const tops = new Set<number>();
        const texts = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
        for (let node = texts.nextNode(); node; node = texts.nextNode()) {
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const r of range.getClientRects()) tops.add(Math.round(r.top));
        }
        return tops.size > 1;
      });
      return {
        wrapped: wrapped.map((e) => e.textContent!.trim()),
        outside: items
          .filter((e) => {
            const r = e.getBoundingClientRect();
            return r.left < 0 || r.right > document.documentElement.clientWidth;
          })
          .map((e) => e.textContent!.trim()),
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        links: !!bar.querySelector("nav")?.checkVisibility(),
        menu: !!bar.querySelector(".bar-menu")?.checkVisibility(),
      };
    });
    expect(found.wrapped, `wrapped at ${width}`).toEqual([]);
    expect(found.outside, `outside at ${width}`).toEqual([]);
    expect(found.overflow, `overflow at ${width}`).toBe(0);
    expect(found.links, `links or menu at ${width}`).toBe(!found.menu);
  }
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
  const shown = await page.locator("#faq summary").allInnerTexts();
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
  expect(text).toMatch(/^# Brightline\n/);
  expect(findBannedWording(text)).toEqual([]);
  const robots = await (await page.request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /expert");
});

test("the logo leads to the front page from every public page", async ({ page }) => {
  for (const path of ["/privacy", "/check", "/expert/sign-in", "/no-such-page"]) {
    await page.goto(path);
    await page.getByRole("link", { name: "Brightline, front page" }).first().click();
    await expect(page).toHaveURL(/localhost:\d+\/$/);
  }
});

test("on a phone the start screen does not scroll sideways, and the link field is one press away", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/check");
  await expect(page.getByRole("button", { name: "Check this tool" })).toBeVisible();
  await page.locator("details.extra > summary").click();
  await expect(page.getByLabel("Link to the tool page")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

// The reading pages are the same kind of page: one heading, no violations, no banned wording.
for (const path of ["/terms", "/privacy", "/changelog"]) {
  test(`${path} is a readable page with one heading, no violations and no banned wording`, async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByRole("main")).toBeVisible();
    await checked(page);
  });
}

test("both sign-in pages offer the other one, and mark the one you are on", async ({ page }) => {
  const picker = page.getByRole("navigation", { name: "Who is signing in" });
  await page.goto("/account");
  await expect(picker.getByRole("link", { name: "Your account" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(picker.getByRole("link", { name: "Expert sign in" })).not.toHaveAttribute(
    "aria-current",
    "page",
  );
  await picker.getByRole("link", { name: "Expert sign in" }).click();
  await expect(page).toHaveURL(/\/expert\/sign-in$/);
  await expect(picker.getByRole("link", { name: "Expert sign in" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await picker.getByRole("link", { name: "Your account" }).click();
  await expect(page).toHaveURL(/\/account$/);
  await expect(picker.getByRole("link", { name: "Your account" })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("after asking for a link the page is one state: its heading, the address, the time limit", async ({
  page,
}) => {
  await page.goto("/account");
  await expect(async () => {
    await page.getByLabel("Email").fill("someone@company.example");
    await expect(page.getByLabel("Email")).toHaveValue("someone@company.example");
  }).toPass();
  await page.getByRole("button", { name: "Send me a link" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Check your email.");
  const state = page.getByRole("status").filter({ hasText: "Check your email." });
  await expect(state).toContainText(
    "If someone@company.example has saved reports, a sign-in link is on its way.",
  );
  await expect(state).toContainText(/It works once, for \d+ minutes\./);
  await expect(page.getByText("Your reports, your tools, one link.")).toHaveCount(0);
  await state.getByRole("button", { name: "Use another address" }).click();
  await expect(page.getByLabel("Email")).toBeVisible();
});
