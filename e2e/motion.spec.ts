// T-064: motion, driven in the built app. With "reduce motion" on, nothing on any screen moves; with
// it off, the public pages do not shift their layout while they arrive.
import { expect, test, type Page } from "@playwright/test";
import { FULL_SCENARIOS } from "../packages/engine/src/index";
import { answerAll, begin } from "./answering";

const PUBLIC = [
  "/",
  "/check",
  "/privacy",
  "/terms",
  "/no-such-page",
  "/account",
  "/expert/sign-in",
];
const H1 = FULL_SCENARIOS.find((s) => s.id === "H1")!;

/** Every element (and its ::before and ::after) that would still animate or ease. */
const moving = (page: Page) =>
  page.evaluate(() => {
    // The root rule stills motion to 0.01 ms, not to nothing; anything above a thousandth of a second still moves.
    const seconds = (list: string) =>
      Math.max(...list.split(",").map((one) => parseFloat(one))) > 0.001 ? 1 : 0;
    const found: string[] = [];
    for (const element of document.querySelectorAll("*")) {
      for (const pseudo of [undefined, "::before", "::after"]) {
        const style = getComputedStyle(element, pseudo);
        const animated = style.animationName !== "none" && seconds(style.animationDuration) > 0;
        const eased = seconds(style.transitionDuration) > 0;
        if (animated || eased)
          found.push(`${element.tagName}.${element.getAttribute("class")}${pseudo ?? ""}`);
      }
    }
    return [...new Set(found)];
  });

test("the probe sees motion when the visitor has not asked for less", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  expect(await moving(page)).not.toEqual([]);
});

test("with reduce motion on, nothing moves on any public screen or in the check", async ({
  page,
}) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of PUBLIC) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(await moving(page), path).toEqual([]);
  }
  await page.goto("/check");
  await begin(page);
  await expect(page.getByRole("button", { name: "Continue" })).toBeVisible();
  expect(await moving(page), "question").toEqual([]);
  await answerAll(page, H1.facts);
  await page.getByRole("button", { name: "Looks right, show my result" }).click();
  await expect(page.getByRole("tab").first()).toBeVisible();
  expect(await moving(page), "result").toEqual([]);
});

test("the public pages arrive without shifting their layout", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  for (const path of PUBLIC) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const shift = await page.evaluate(
      () =>
        new Promise<number>((done) => {
          let total = 0;
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries() as unknown as {
              value: number;
              hadRecentInput: boolean;
            }[])
              if (!entry.hadRecentInput) total += entry.value;
          }).observe({ type: "layout-shift", buffered: true });
          setTimeout(() => done(total), 1500);
        }),
    );
    console.log(`CLS ${path} ${shift.toFixed(4)}`);
    expect(shift, path).toBeLessThan(0.1);
  }
});
