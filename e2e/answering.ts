// Answers one screen of the flow the way a scripted customer would.
import { expect, type Locator, type Page } from "@playwright/test";
import { FULL_FACTS, type Answers } from "../packages/engine/src/index";
import { SCREENING_FACTS, screenOf, toTicks } from "../apps/web/src/lib/screening";

export const sheet = (page: Page) => page.locator("form.ask");
export const title = (page: Page) => sheet(page).getByRole("heading", { level: 1 });
/** Presses the label of an option: the real input sits under its drawn mark. */
export const tick = (scope: Page | Locator, selector: string) =>
  scope.locator(`label:has(${selector})`).click();
export const BANNED_SCREEN = "Does your tool do any of these?";

/** Fills the start screen (link first, then the two names) and presses "Check this tool". */
export async function begin(
  page: Page,
  company = "Northstar Support Ltd",
  tool = "Support Assistant",
  link = "",
) {
  // Typing before the page is ready is lost when it takes over the form.
  const go = page.getByRole("button", { name: "Check this tool" });
  await expect(
    page.getByRole("heading", { level: 1, name: "Which AI tool do you use?" }),
  ).toBeVisible();
  if (link) {
    await page.locator("details.extra > summary").click();
    await page.getByLabel("Link to the tool page").fill(link);
  }
  // Text typed before the page takes over the form is lost, so type until it stays.
  for (const [label, text] of [
    ["Tool name", tool],
    ["Company name", company],
  ] as const) {
    await expect(async () => {
      await page.getByLabel(label).fill(text);
      await expect(page.getByLabel(label)).toHaveValue(text, { timeout: 500 });
    }).toPass();
  }
  // A tool that arrives pre-filled (from the tools list) has the box ticked already.
  if (!(await page.locator("input[name=agreed]").isChecked()))
    await tick(page, "input[name=agreed]");
  await expect(go).toBeEnabled();
  await go.click();
}

/** Returns the questions the screen settled. */
export async function answerOne(page: Page, facts: Answers): Promise<string[]> {
  const text = await title(page).innerText();
  const form = sheet(page);
  let settled: string[];
  if (text === BANNED_SCREEN) {
    const ticks = toTicks(facts);
    for (const row of ticks.rows) await tick(form, `input[value="${row}"]`);
    for (const id of ticks.unsure) await tick(form, `input[value="${id}.unsure"]`);
    if (!ticks.rows.length && !ticks.unsure.length) await tick(form, "input[name=none]");
    settled = SCREENING_FACTS.map((f) => f.id);
  } else {
    const fact = FULL_FACTS.find((f) => f.question === text)!;
    await tick(form, `input[value="${facts[fact.id]}"]`);
    settled = [fact.id];
  }
  await form.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { level: 1, name: text, exact: true })).toHaveCount(0);
  return settled;
}

export async function answerAll(page: Page, facts: Answers): Promise<string[]> {
  const asked: string[] = [];
  const check = page.getByRole("heading", { name: "Check your answers" });
  await expect(sheet(page).or(check).first()).toBeVisible();
  while (!(await check.isVisible())) asked.push(...(await answerOne(page, facts)));
  return asked;
}

/**
 * The screens an ordered list of questions comes to: consecutive questions that share a screen
 * (the banned-use ones) are one screen answered together, so their order inside it is not a
 * page order. One producer: the web app's own `screenOf`.
 */
export function byScreen(order: readonly string[]): string[][] {
  const screens: string[][] = [];
  let last: string | undefined;
  for (const id of order) {
    const screen = screenOf(id);
    if (screen === last) screens[screens.length - 1]!.push(id);
    else screens.push([id]);
    last = screen;
  }
  return screens.map((ids) => ids.sort());
}
