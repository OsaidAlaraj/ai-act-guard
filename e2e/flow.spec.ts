import AxeBuilder from "@axe-core/playwright";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import {
  FULL_FACTS as FACTS,
  FULL_SCENARIOS,
  findBannedWording,
  REPORT_SECTIONS,
  runFull,
  type FullScenario as Scenario,
} from "../packages/engine/src/index";

const pick = (id: string) => FULL_SCENARIOS.find((s) => s.id === id)!;
/** A vendor chatbot at a private deployer: the short, ordinary path. */
const CHATBOT = pick("H7");

const VERDICT = {
  applies: "● Applies",
  "does-not-apply": "○ Does not apply",
  "cannot-tell": "◐ Can’t tell yet",
} as const;

test.beforeEach(async ({ page }) => {
  if (!process.env.E2E_NEGATIVE) return;
  // Planted fault: the page misspells a verdict.
  await page.addInitScript(() => {
    new MutationObserver(() => {
      for (const p of document.querySelectorAll("p.verdict")) {
        if (p.textContent?.includes("Applies")) p.textContent = "● Applie";
      }
    }).observe(document, { subtree: true, childList: true });
  });
});

async function start(page: Page) {
  await page.goto("/");
  await page.getByLabel("Company name").fill("Northstar Support Ltd");
  await page.getByLabel("Tool name").fill("Support Assistant");
  await page.getByRole("button", { name: "Start" }).click();
}

const questionForm = (page: Page) => page.locator("form:not([inert]):has(fieldset)");

async function answerOne(page: Page, scenario: Scenario): Promise<string> {
  const form = questionForm(page);
  const text = await form.getByRole("heading", { level: 1 }).innerText();
  const fact = FACTS.find((f) => f.question === text)!;
  await form.locator(`input[value="${scenario.facts[fact.id]}"]`).check();
  await form.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { level: 1, name: text })).toHaveCount(0);
  return fact.id;
}

async function answerAll(page: Page, scenario: Scenario): Promise<string[]> {
  const asked: string[] = [];
  const check = page.getByRole("heading", { name: "Check your answers" });
  while (!(await check.isVisible())) asked.push(await answerOne(page, scenario));
  return asked;
}

async function accessible(page: Page) {
  await page.waitForTimeout(1500); // let entrances finish: mid-fade text fails contrast
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  expect(findBannedWording(await page.locator("body").innerText())).toEqual([]);
}

for (const scenario of [CHATBOT, pick("H1"), pick("H2")]) {
  test(`${scenario.id} ${scenario.title}: entry to result`, async ({ page }) => {
    await start(page);
    expect(await answerAll(page, scenario)).toEqual(runFull(scenario.facts).questionsAsked);
    await page.getByRole("button", { name: "Looks right, show my result" }).click();
    const expected = runFull(scenario.facts).result.obligations;
    // Grouped on screen: what applies, then what is open, then the rest.
    const order = ["applies", "cannot-tell", "does-not-apply"];
    const grouped = [...expected].sort(
      (a, b) => order.indexOf(a.verdict) - order.indexOf(b.verdict),
    );
    await expect(page.locator("p.verdict")).toHaveText(grouped.map((o) => VERDICT[o.verdict]));
    const star = page.getByRole("navigation", { name: "Rules at a glance" }).getByRole("link");
    const attention = grouped.filter((o) => o.verdict !== "does-not-apply");
    await expect(star).toHaveCount(attention.length);
    await star.last().click();
    await expect(page.locator(`#duty-${attention.at(-1)!.ruleId}`)).toBeInViewport();
    await expect(page.getByRole("complementary", { name: "Expert review" })).toHaveCount(
      runFull(scenario.facts).result.review.level === "automatic" ? 0 : 1,
    );
    await page.getByRole("heading", { name: /^Does not apply \(/ }).click();
    for (const card of (await page.locator("ul.duties > li").all()).slice(0, 6)) {
      await card.getByText("Sources").click();
      await expect(card.getByRole("link").first()).toHaveAttribute("href", /^https?:/);
    }
  });
}

test("every screen passes axe and has no banned wording", async ({ page }) => {
  await page.goto("/");
  await accessible(page);
  await start(page);
  await accessible(page);
  await answerAll(page, CHATBOT);
  await accessible(page);
  await page.getByRole("button", { name: "Looks right, show my result" }).click();
  await accessible(page);
});

/** Tabs until the focused element matches, as a keyboard user would. */
async function tabTo(page: Page, selector: string, text = "") {
  for (let i = 0; i < 40; i += 1) {
    const found = await page.evaluate(
      ([sel, wanted]) => {
        const el = document.activeElement;
        return (
          !!el && el.matches(sel!) && !el.closest("[inert]") && el.textContent!.includes(wanted!)
        );
      },
      [selector, text],
    );
    if (found) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`keyboard never reached ${selector} ${text}`);
}

test("the whole flow works with the keyboard alone", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Company name").focus();
  await page.keyboard.type("Northstar");
  await page.keyboard.press("Tab");
  await page.keyboard.type("A".repeat(80));
  await page.keyboard.press("Enter");
  const check = page.getByRole("heading", { name: "Check your answers" });
  while (!(await check.isVisible())) {
    const heading = questionForm(page).getByRole("heading", { level: 1 });
    await expect(heading).toBeFocused();
    const text = await heading.innerText();
    await tabTo(page, "input[type=radio]");
    await page.keyboard.press("Space");
    await tabTo(page, "button[type=submit]");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { level: 1, name: text })).toHaveCount(0);
  }
  await expect(check).toBeFocused();
  await tabTo(page, "button", "Looks right");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: /^What applies to/ })).toBeFocused();
});

test("back, change and reload keep the answers right", async ({ page }) => {
  await start(page);
  await answerOne(page, CHATBOT);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: FACTS[1]!.question })).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(questionForm(page).getByRole("heading", { level: 1 })).toHaveText(
    FACTS[0]!.question,
  );

  await answerAll(page, CHATBOT);
  await page.getByRole("button", { name: `Change: ${FACTS[1]!.question}` }).click();
  await expect(questionForm(page).getByRole("heading", { level: 1 })).toHaveText(
    FACTS[1]!.question,
  );
  await expect(page.getByText("What you told us (1)")).toBeVisible();

  await page.evaluate(() => sessionStorage.setItem("aag-flow", '{"order":["usesAi"]}'));
  await page.reload();
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
});

/** The furthest a question card was seen away from its resting place while arriving. */
async function travel(context: BrowserContext, reducedMotion: "reduce" | "no-preference") {
  const page = await context.newPage(); // a new tab has no stored answers
  await page.emulateMedia({ reducedMotion });
  await page.goto("/");
  await page.waitForTimeout(2500); // the flow screens load after the first paint
  await page.getByLabel("Company name").fill("Northstar");
  await page.getByLabel("Tool name").fill("Support Assistant");
  return page.evaluate(async () => {
    let furthest = 0;
    document.querySelector<HTMLButtonElement>("button[type=submit]")!.click();
    const t0 = performance.now();
    await new Promise<void>((done) => {
      const tick = () => {
        const card = document.querySelector("form:has(fieldset)");
        if (card) {
          const { m42 } = new DOMMatrix(getComputedStyle(card).transform);
          furthest = Math.max(furthest, Math.abs(m42));
        }
        if (performance.now() - t0 < 1200) requestAnimationFrame(tick);
        else done();
      };
      requestAnimationFrame(tick);
    });
    return furthest;
  });
}

test("reduced motion removes travel", async ({ context }) => {
  expect(await travel(context, "no-preference")).toBeGreaterThan(5);
  expect(await travel(context, "reduce")).toBe(0);
});

test("an answer lands while the next card is still arriving", async ({ page }) => {
  await start(page);
  await answerOne(page, CHATBOT);
  const form = questionForm(page);
  await form.getByRole("radio").nth(1).check({ force: true });
  await expect(form.getByRole("button", { name: "Continue" })).toBeEnabled();
});

test("next question appears fast and no frame stalls while cards fly", async ({ page }) => {
  await start(page);
  await page.waitForTimeout(1500);
  const form = questionForm(page);
  await form.getByRole("radio").first().check();
  const measured = await page.evaluate(async () => {
    const before = document.querySelector("form:not([inert]) h1")!.textContent;
    const frames: number[] = [];
    let last = performance.now();
    const t0 = last;
    let shown = 0;
    document.querySelector<HTMLButtonElement>("form button[type=submit]")!.click();
    await new Promise<void>((done) => {
      const tick = (now: number) => {
        frames.push(now - last);
        last = now;
        const heading = document.querySelector("form:not([inert]) h1")?.textContent;
        if (!shown && heading && heading !== before) shown = now - t0;
        if (now - t0 < 900) requestAnimationFrame(tick);
        else done();
      };
      requestAnimationFrame(tick);
    });
    return { shown, worst: Math.max(...frames.slice(1)) };
  });
  expect(measured.shown).toBeGreaterThan(0);
  expect(measured.shown).toBeLessThan(200);
  // Shared CI runners stall frames on their own, so the frame budget is judged locally.
  if (!process.env.CI) expect(measured.worst).toBeLessThan(50);
});

test("focus follows every screen change", async ({ page }) => {
  await start(page);
  await answerAll(page, CHATBOT);
  await expect(page.getByRole("heading", { name: "Check your answers" })).toBeFocused();
  await page.getByRole("button", { name: "Start over" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
});

test("an entry error keeps what was typed", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Company name").fill("Northstar");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.locator("form [role=alert]")).toBeVisible();
  await expect(page.getByLabel("Company name")).toHaveValue("Northstar");
});

test("a narrow screen keeps every step for screen readers, without side scroll", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await start(page);
  await expect(
    page.getByRole("navigation", { name: "Decision path" }).getByRole("listitem"),
  ).toHaveCount(8);
  expect(await page.evaluate(() => document.body.scrollWidth)).toBeLessThanOrEqual(320);
});

test("every new screen opens at its top, with the heading in view", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await start(page);
  const scenario = CHATBOT;
  const check = page.getByRole("heading", { name: "Check your answers" });
  const atTop = async (name: ReturnType<Page["getByRole"]>) => {
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    await expect(name).toBeInViewport();
  };
  while (!(await check.isVisible())) {
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await answerOne(page, scenario);
    await atTop(page.locator("main h1").last());
  }
  await page.getByRole("button", { name: "Looks right, show my result" }).click();
  await atTop(page.getByRole("heading", { level: 1 }));
});

test("start cannot send the form before the page is ready", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Start" })).toBeDisabled();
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
  await answerOne(page, CHATBOT);
  await expect(page.getByText("What you told us (1)")).toBeVisible();
});

test("a missing field is marked and focused", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Company name").fill("Northstar");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByLabel("Tool name")).toBeFocused();
  await expect(page.getByLabel("Tool name")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("Company name")).not.toHaveAttribute("aria-invalid", "true");
});

test("the answers panel closes on Escape", async ({ page }) => {
  await start(page);
  const summary = page.getByText(/What you told us/);
  await summary.click();
  await expect(page.locator(".persona details")).toHaveAttribute("open", "");
  await page.keyboard.press("Escape");
  await expect(page.locator(".persona details")).not.toHaveAttribute("open");
});

test("a field's name focuses it, and typing clears its error", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start" }).click();
  const company = page.getByLabel("Company name");
  await expect(company).toHaveAttribute("aria-invalid", "true");
  await page.getByText("Tool name", { exact: true }).click();
  await expect(page.getByLabel("Tool name")).toBeFocused();
  await company.fill("Northstar");
  await expect(company).not.toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("form [role=alert]")).toHaveText("Enter a tool name.");
});

test("the full report opens section by section and downloads as a PDF", async ({ page }) => {
  await start(page);
  await answerAll(page, pick("H1"));
  await page.getByRole("button", { name: "Looks right, show my result" }).click();
  const report = page.getByRole("region", { name: "Full report" });
  await expect(report.locator("details")).toHaveCount(REPORT_SECTIONS.length);
  for (const { title } of REPORT_SECTIONS) await report.getByText(title).first().click();
  await accessible(page);
  const file = page.waitForEvent("download");
  await report.getByRole("button", { name: "Download PDF" }).click();
  expect((await file).suggestedFilename()).toBe("ai-act-report.pdf");
});
