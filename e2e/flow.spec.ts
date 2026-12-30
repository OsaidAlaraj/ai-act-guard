import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  FULL_FACTS as FACTS,
  FULL_SCENARIOS,
  findBannedWording,
  REPORT_SECTIONS,
  runFull,
} from "../packages/engine/src/index";
import { answerAll, answerOne, begin, BANNED_SCREEN, byScreen, sheet, title } from "./answering";

const pick = (id: string) => FULL_SCENARIOS.find((s) => s.id === id)!;
/** A vendor chatbot at a private deployer: the short, ordinary path. */
const CHATBOT = pick("H7");

const VERDICT = {
  applies: "Applies",
  "does-not-apply": "Doesn’t apply",
  "cannot-tell": "Can’t tell yet",
} as const;

test.beforeEach(async ({ page }) => {
  if (!process.env.E2E_NEGATIVE) return;
  // Planted fault: the page misspells a verdict.
  await page.addInitScript(() => {
    new MutationObserver(() => {
      for (const p of document.querySelectorAll(".says")) {
        if (p.textContent?.includes("Applies")) p.textContent = "Applie";
      }
    }).observe(document, { subtree: true, childList: true });
  });
});

async function start(page: Page) {
  await page.goto("/check");
  await begin(page);
}

const confirm = (page: Page) =>
  page.getByRole("button", { name: "Looks right, show my result" }).click();
const check = (page: Page) => page.getByRole("heading", { name: "Check your answers" });
const answersButton = (page: Page) => page.getByRole("button", { name: /^Your answers/ });

async function accessible(page: Page) {
  // Let entrances finish: mid-fade text fails contrast. Looping animations never do.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => undefined)),
    ),
  );
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  expect(findBannedWording(await page.locator("body").innerText())).toEqual([]);
}

// The page asks what the engine asks, screen by screen, in the same order (T-052 ranking),
// for every scenario: the set is derived from FULL_SCENARIOS, not listed.
for (const scenario of FULL_SCENARIOS) {
  test(`${scenario.id}: page order matches the engine's questionsAsked`, async ({ page }) => {
    await start(page);
    const asked = runFull(scenario.facts).questionsAsked;
    expect(byScreen(await answerAll(page, scenario.facts))).toEqual(byScreen(asked));
  });
}

// H10 is another Annex III area than hiring; H11 provides a general-purpose model.
for (const scenario of [CHATBOT, pick("H1"), pick("H2"), pick("H10"), pick("H11")]) {
  test(`${scenario.id} ${scenario.title}: entry to result`, async ({ page }) => {
    await start(page);
    expect(byScreen(await answerAll(page, scenario.facts))).toEqual(
      byScreen(runFull(scenario.facts).questionsAsked),
    );
    await confirm(page);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Support Assistant");
    const { result } = runFull(scenario.facts);
    // The counts at the head of the result are the engine's own (the scope line is not a counted rule).
    const tally = page.locator(".answer-tally > div");
    for (const [i, verdict] of (["applies", "cannot-tell", "does-not-apply"] as const).entries()) {
      const count = result.obligations.filter(
        (o) => o.ruleId !== "2-scope" && o.verdict === verdict,
      ).length;
      await expect(tally.nth(i).locator("dt")).toHaveText(VERDICT[verdict]);
      await expect(tally.nth(i).locator("dd")).toHaveText(String(count));
    }
    await expect(
      page.getByRole("tab", {
        name: result.review.level === "compliance-expert" ? "Ask an expert" : "Ask a lawyer",
      }),
    ).toBeVisible();
    // Each rule opens its reasons, and the sources it names are links.
    for (const rule of (await page.locator(".rules-list li > button:visible").all()).slice(0, 4)) {
      await rule.click();
      await expect(
        page.getByRole("region", { name: "Why, for the chosen rule" }).getByRole("link").first(),
      ).toHaveAttribute("href", /^(https?:|\/)/);
    }
  });
}

test("every screen passes axe and has no banned wording", async ({ page }) => {
  test.setTimeout(90_000); // about fifteen axe passes, each after its entrance
  await page.goto("/check");
  await accessible(page);
  await page.locator("details.extra > summary").click();
  await accessible(page);
  // Pressed empty, the start screen names what is missing.
  await expect(page.getByRole("button", { name: "Check this tool" })).toBeEnabled();
  await page.getByRole("button", { name: "Check this tool" }).click();
  await accessible(page);
  await begin(page);
  await accessible(page);
  await answerOne(page, CHATBOT.facts);
  // The answers popup is on the question screens; the check screen lists them itself.
  await answersButton(page).click();
  await accessible(page);
  await page.keyboard.press("Escape");
  await answerOne(page, CHATBOT.facts);
  // The scope question comes before the banned-use screen.
  await answerOne(page, CHATBOT.facts);
  await expect(title(page)).toHaveText(BANNED_SCREEN);
  await accessible(page);
  await answerAll(page, CHATBOT.facts);
  await accessible(page);
  await confirm(page);
  await accessible(page);
  for (const tab of await page.getByRole("tab").all()) {
    await tab.click();
    await accessible(page);
  }
});

/** Tabs until the focused element matches, as a keyboard user would. */
async function tabTo(page: Page, selector: string, text = "") {
  for (let i = 0; i < 60; i += 1) {
    const found = await page.evaluate(
      ([sel, wanted]) => {
        const el = document.activeElement;
        return !!el && el.matches(sel!) && el.textContent!.includes(wanted!);
      },
      [selector, text],
    );
    if (found) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`keyboard never reached ${selector} ${text}`);
}

test("the whole flow works with the keyboard alone", async ({ page }) => {
  await page.goto("/check");
  // Focus is lost when the page takes over the form, so wait for that first.
  await expect(page.getByRole("button", { name: "Check this tool" })).toBeEnabled();
  await page.getByLabel("Tool name").focus();
  await page.keyboard.type("A".repeat(80));
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Company name")).toBeFocused();
  await page.keyboard.type("Northstar");
  await tabTo(page, "input[name=agreed]");
  await page.keyboard.press("Space");
  await page.keyboard.press("Enter");
  await expect(sheet(page)).toBeVisible();
  while (!(await check(page).isVisible())) {
    await expect(title(page)).toBeFocused();
    const text = await title(page).innerText();
    await tabTo(page, "input[type=radio], input[type=checkbox]");
    await page.keyboard.press("Space");
    await tabTo(page, "button[type=submit]");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1, name: text, exact: true })).toHaveCount(0);
  }
  await expect(check(page)).toBeFocused();
  await tabTo(page, "button", "Looks right");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: /^\d+ of \d+ rules apply to/ })).toBeFocused();
});

test("going back keeps every answer, and so does the start page", async ({ page }) => {
  await start(page);
  await answerOne(page, CHATBOT.facts);
  await page.getByRole("button", { name: "Back" }).click();
  await expect(title(page)).toHaveText(FACTS[0]!.question);
  // Nothing was added to be read, so the side panel has nothing to quote.
  await expect(page.getByText("Nothing to quote yet.")).toBeVisible();
  await expect(sheet(page).locator(`input[value="${CHATBOT.facts.usesAi}"]`)).toBeChecked();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByLabel("Company name")).toHaveValue("Northstar Support Ltd");
  await expect(page.getByLabel("Tool name")).toHaveValue("Support Assistant");
  await page.getByRole("button", { name: "Check this tool" }).click();
  await expect(sheet(page).locator(`input[value="${CHATBOT.facts.usesAi}"]`)).toBeChecked();
});

test("the browser's Back button steps back inside the flow", async ({ page }) => {
  await start(page);
  await answerOne(page, CHATBOT.facts);
  await page.goBack();
  await expect(title(page)).toHaveText(FACTS[0]!.question);
  await expect(sheet(page).locator("input:checked")).toHaveCount(1);
});

test("changing one answer goes straight back to the answers", async ({ page }) => {
  await start(page);
  await answerAll(page, CHATBOT.facts);
  await page.getByRole("button", { name: `Change: ${FACTS[0]!.question}` }).click();
  await expect(title(page)).toHaveText(FACTS[0]!.question);
  await sheet(page).getByRole("button", { name: "Continue" }).click();
  await expect(check(page)).toBeVisible();
});

test("a reload keeps the answers, and a tampered one starts over", async ({ page }) => {
  await start(page);
  await answerOne(page, CHATBOT.facts);
  await page.reload();
  await expect(title(page)).toHaveText(FACTS[1]!.question);
  await page.evaluate(() => sessionStorage.setItem("aag-flow", '{"order":["usesAi"]}'));
  await page.reload();
  await expect(page.getByLabel("Tool name")).toBeVisible();
});

for (const [width, height] of [
  [1440, 900],
  [1280, 620],
  [390, 800],
] as const) {
  test(`at ${width}x${height} the start page and the question step never scroll sideways`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const size = () =>
      page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
      ]);
    await page.goto("/check");
    // The glass window may be taller than a short screen; it must never be wider.
    expect((await size())[0]).toBe(width);
    await start(page);
    for (let i = 0; i < 5; i += 1) {
      await expect(sheet(page)).toBeVisible();
      expect((await size())[0]).toBe(width);
      await expect(sheet(page).getByRole("button", { name: "Continue" })).toBeVisible();
      await answerOne(page, CHATBOT.facts);
    }
  });
}

test("reduced motion removes travel", async ({ page }) => {
  const animation = () =>
    page.locator(".ask-a").evaluate((el) => getComputedStyle(el).animationName);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await start(page);
  expect(await animation()).toBe("come");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await animation()).toBe("none");
});

test("the next question appears fast", async ({ page }) => {
  await start(page);
  await page.waitForTimeout(1500);
  await sheet(page).locator("label.option").first().click();
  const shown = await page.evaluate(async () => {
    const heading = () => document.querySelector("form.ask h1")?.textContent;
    const before = heading();
    const t0 = performance.now();
    document.querySelector<HTMLButtonElement>("form.ask button[type=submit]")!.click();
    while (heading() === before && performance.now() - t0 < 1000) {
      await new Promise(requestAnimationFrame);
    }
    return performance.now() - t0;
  });
  expect(shown).toBeLessThan(200);
});

test("focus follows every screen change", async ({ page }) => {
  await start(page);
  await answerAll(page, CHATBOT.facts);
  await expect(check(page)).toBeFocused();
  await page.getByRole("button", { name: "Start over" }).click();
  await page.getByRole("button", { name: "Delete and start over" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});

test("an empty name stops the step, and typing clears the error", async ({ page }) => {
  await page.goto("/check");
  await expect(page.getByRole("button", { name: "Check this tool" })).toBeEnabled();
  await page.getByRole("button", { name: "Check this tool" }).click();
  const tool = page.getByLabel("Tool name");
  const alerts = page.locator("form [role=alert]");
  await expect(alerts.filter({ hasText: "Enter a tool name." })).toHaveCount(1);
  await expect(alerts.filter({ hasText: "Enter a company name." })).toHaveCount(1);
  await expect(tool).toBeFocused();
  await expect(tool).toHaveAttribute("aria-invalid", "true");
  await tool.fill("Support Assistant");
  await expect(tool).not.toHaveAttribute("aria-invalid", "true");
  await page.getByRole("button", { name: "Check this tool" }).click();
  await expect(alerts.filter({ hasText: "Enter a company name." })).toHaveCount(1);
  await expect(alerts.filter({ hasText: "Enter a tool name." })).toHaveCount(0);
  await expect(page.getByLabel("Company name")).toBeFocused();
});

test("a narrow screen keeps every section for screen readers", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await start(page);
  await expect(
    page.getByRole("navigation", { name: "Progress" }).getByRole("listitem"),
  ).toHaveCount(7);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("start cannot send the form before the page is ready", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/check");
  await expect(page.getByRole("button", { name: "Check this tool" })).toBeDisabled();
  await context.close();
});

test("the flow still works when the browser blocks storage", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "sessionStorage", {
      get: () => {
        throw new DOMException("blocked", "SecurityError");
      },
    });
  });
  await start(page);
  await answerOne(page, CHATBOT.facts);
  await expect(title(page)).toHaveText(FACTS[1]!.question);
  await expect(answersButton(page)).toBeVisible();
});

test("the answers panel opens at the side and closes on Escape", async ({ page }) => {
  await start(page);
  await answerOne(page, CHATBOT.facts);
  await answersButton(page).click();
  const panel = page.getByRole("dialog", { name: "Your answers" });
  await expect(panel).toBeInViewport({ ratio: 0.9 });
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(answersButton(page)).toBeFocused();
});

test("the full report opens section by section and downloads as a PDF", async ({ page }) => {
  await start(page);
  await answerAll(page, pick("H1").facts);
  await confirm(page);
  await page.getByRole("tab", { name: "Full report" }).click();
  const report = page.getByRole("region", { name: "Full report" });
  const rail = report.getByRole("navigation", { name: "Report sections" });
  await expect(rail.getByRole("listitem")).toHaveCount(REPORT_SECTIONS.length);
  for (const { title } of REPORT_SECTIONS) {
    await rail.getByRole("button", { name: title, exact: true }).click();
    await expect(report.getByRole("heading", { level: 2, name: title, exact: true })).toBeVisible();
  }
  await accessible(page);
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF" }).first().click();
  // Accounts are open here, so the PDF asks for an address first; this answer skips it.
  await page.getByRole("button", { name: "Just download" }).click();
  expect((await file).suggestedFilename()).toMatch(/^brightline-.+-report\.pdf$/);
});

test("a credit tool's report names its Annex III point, its ceilings and plain source labels", async ({
  page,
}) => {
  await start(page);
  await answerAll(page, pick("H10").facts);
  await confirm(page);
  await page.getByRole("tab", { name: "Full report" }).click();
  const report = page.getByRole("region", { name: "Full report" });
  const rail = report.getByRole("navigation", { name: "Report sections" });
  const titleOf = (id: string) => REPORT_SECTIONS.find((s) => s.id === id)!.title;
  await rail.getByRole("button", { name: titleOf("penalties"), exact: true }).click();
  await expect(report.getByText("EUR 15 million").first()).toBeVisible();
  await expect(report.getByText("Article 99(6a)", { exact: false }).first()).toBeVisible();
  await rail.getByRole("button", { name: titleOf("rules"), exact: true }).click();
  await expect(report.getByRole("link", { name: /^Annex III, point 5/ }).first()).toBeVisible();
  await expect(report.getByRole("link", { name: /^Article 43/ }).first()).toBeVisible();
  // The official heading of Article 48 is banned wording on a result page; only its number shows.
  expect(findBannedWording(await report.innerText())).toEqual([]);
});
