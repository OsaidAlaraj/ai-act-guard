// Answers one screen of the flow the way a scripted customer would.
import { expect, type Page } from "@playwright/test";
import { FULL_FACTS, type Answers } from "../packages/engine/src/index";
import { SCREENING_FACTS, screenOf, toTicks } from "../apps/web/src/lib/screening";

export const sheet = (page: Page) => page.locator("form.sheet");
export const title = (page: Page) => sheet(page).getByRole("heading", { level: 1 });
export const BANNED_SCREEN = "Does your tool do any of these?";

/** Fills the start screen (link first, then the two names) and presses "Check this tool". */
export async function begin(
  page: Page,
  company = "Northstar Support Ltd",
  tool = "Support Assistant",
  link = "",
) {
  // Typing before the page is ready is lost when it takes over the form.
  await expect(page.getByRole("button", { name: "Check this tool" })).toBeEnabled();
  if (link) await page.getByLabel("Link to the tool page").fill(link);
  await page.getByLabel("Tool name").fill(tool);
  await page.getByLabel("Company name").fill(company);
  await page.getByRole("button", { name: "Check this tool" }).click();
}

/** Returns the questions the screen settled. */
export async function answerOne(page: Page, facts: Answers): Promise<string[]> {
  const text = await title(page).innerText();
  const form = sheet(page);
  let settled: string[];
  if (text === BANNED_SCREEN) {
    const ticks = toTicks(facts);
    for (const row of ticks.rows) await form.locator(`input[value="${row}"]`).check();
    for (const id of ticks.unsure) await form.locator(`input[value="${id}.unsure"]`).check();
    if (!ticks.rows.length && !ticks.unsure.length) await form.locator("input[name=none]").check();
    settled = SCREENING_FACTS.map((f) => f.id);
  } else {
    const fact = FULL_FACTS.find((f) => f.question === text)!;
    await form.locator(`input[value="${facts[fact.id]}"]`).check();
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
