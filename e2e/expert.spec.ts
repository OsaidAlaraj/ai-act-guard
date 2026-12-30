import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  findBannedWording,
  FULL_FACTS as FACTS,
  FULL_SCENARIOS,
  LEGAL_TEST_STEPS,
  parseTestCase,
  runFull,
} from "../packages/engine/src/index";
import { createServer } from "node:http";

// Invented values that match playwright.config's webServer environment.
const EMAIL = "expert@example.test";
const PASSWORD = "test-password-123";
const INVITE = "test-invite-code";

/** A hiring provider: always goes to a lawyer. */
const H2 = FULL_SCENARIOS.find((s) => s.id === "H2")!;

test.describe.configure({ mode: "serial" });

async function accessible(page: Page) {
  await page.waitForTimeout(1500);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
  expect(findBannedWording(await page.locator("body").innerText())).toEqual([]);
}

const CHECK = "3f1c2b9a-5d4e-4c8f-9a1b-2c3d4e5f6a7b";
/** What /check saves for one finished result, as the routes read it. */
const saved = (
  company: string,
  tool: string,
  facts: object,
  check: string,
  extra: object = {},
) => ({
  started: true,
  confirmed: true,
  company,
  tool,
  answers: facts,
  order: runFull(facts as never).questionsAsked,
  check,
  ...extra,
});

async function signIn(page: Page, code?: string) {
  await page.goto("/expert/sign-in");
  // The form is sent by the page's own script, so it must have woken up first.
  await page.waitForLoadState("networkidle");
  if (code) await page.getByRole("button", { name: /First time here/ }).click();
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  if (code) await page.getByLabel("Invite code").fill(code);
  const send = page.getByRole("button", { name: code ? "Create account" : "Sign in" });
  await send.click();
  // The auth library allows a few sign-ins per ten seconds; a fast run waits that window out once.
  const slow = page.getByRole("alert").filter({ hasText: "Too many attempts" });
  if (
    await slow.waitFor({ timeout: 3000 }).then(
      () => true,
      () => false,
    )
  ) {
    await page.waitForTimeout(11_000);
    await send.click();
  }
}

test("expert pages and sign-up are closed to strangers", async ({ page, request }) => {
  for (const path of ["/expert", "/expert/anything"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/expert\/sign-in$/);
  }
  const join = (email: string, code: string) =>
    request.post("/api/auth/sign-up/email", {
      headers: { "x-invite-code": code, origin: "http://localhost:3100" },
      data: { email, password: PASSWORD, name: email },
    });
  expect((await join(EMAIL, "wrong-invite-code")).status()).toBe(403);
  expect((await join("stranger@example.test", INVITE)).status()).toBe(403);
});

test("an escalated result reaches the queue, and the expert's answer is kept", async ({ page }) => {
  test.slow(); // two people and several axe passes: well over the default 30 seconds
  // The customer's side is /check, which has its own tests: here the same requests it makes.
  const send = (extra: object, facts: object = H2.facts) =>
    page.request.post("/api/cases", {
      data: saved("TalentCo", "TalentRank", facts, CHECK, extra),
    });
  // F-37: nothing goes to the experts until the person sends it.
  expect((await send({})).status()).toBe(400);
  expect((await send({ send: true })).status()).toBe(200);
  // They ask for a person: one address.
  expect((await send({ email: "talent@example.test" })).status()).toBe(200);

  await signIn(page, INVITE);
  await expect(page).toHaveURL(/\/expert$/);
  await accessible(page);
  // One check is one case, however often it was sent.
  await expect(page.getByRole("link", { name: /TalentRank\s*TalentCo/ })).toHaveCount(1);
  await page
    .getByRole("link", { name: /TalentRank\s*TalentCo/ })
    .first()
    .click();
  await expect(page.getByRole("heading", { name: "The position" })).toBeVisible();
  await expect(page.getByRole("link", { name: "talent@example.test" })).toBeVisible();

  // A changed answer updates that case and says which question moved.
  const question = FACTS.find((f) => f.id === "sectorOrCountries")!.question;
  expect((await send({}, { ...H2.facts, sectorOrCountries: "yes" })).status()).toBe(200);
  await page.reload();
  await expect(page.getByText(`changed: ${question}`, { exact: false })).toBeVisible();
  await accessible(page);
  await page.getByLabel("Expected role").selectOption("provider");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(`Saved by ${EMAIL}`, { exact: false })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Expected role")).toHaveValue("provider");
  // Saved text alone does not take a case out of Waiting.
  await page.getByRole("button", { name: "Mark as answered" }).click();
  await expect(page).toHaveURL(/\/expert$/);

  // The model here is a stand-in that cannot describe; the case still works without it.
  await page.context().clearCookies();
  await page.reload();
  await expect(page).toHaveURL(/\/expert\/sign-in$/);
  await signIn(page);
  await expect(page).toHaveURL(/\/expert$/);
});

test("an expert writes a test case and the runner can download it", async ({ page, request }) => {
  expect((await request.get("/expert/export")).status()).toBe(404);
  await signIn(page);
  await expect(page).toHaveURL(/\/expert$/);
  await page.getByRole("link", { name: "Test cases", exact: true }).click();
  await accessible(page);
  await page.getByRole("link", { name: "Write a test case" }).click();
  await page.getByLabel("Title").fill("Invented chatbot");
  await page.getByRole("button", { name: "Save test case" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "a description" })).toBeVisible();
  await expect(page.getByLabel("Title")).toHaveValue("Invented chatbot");

  await page.getByLabel("Invented description").fill("An invented shop chatbot.");
  await page.getByRole("tab", { name: "Reference answer" }).click();
  await page.getByLabel("Expected role").selectOption("deployer");
  await accessible(page);
  await page.getByRole("button", { name: "Save test case" }).click();
  await expect(page.locator("#main").getByRole("status").first()).toHaveText("Saved.");
  await expect(page.getByLabel("Expected role")).toHaveValue("deployer");

  const file = await page.request.get("/expert/export");
  const cases = (await file.json()).map(parseTestCase);
  expect(cases.map((c: { title: string }) => c.title)).toContain("Invented chatbot");
  // The correction above has no page or description to read, so it is left out.
  expect(cases.some((c: { id: string }) => c.id.startsWith("correction-"))).toBe(false);
  expect(await file.text()).not.toContain("TalentCo");
});

test("the menu reaches every expert page, and each page tells the expert where things stand", async ({
  page,
}) => {
  test.slow(); // seven pages, each a full load and an axe pass
  await signIn(page);
  await expect(page).toHaveURL(/\/expert$/);
  const menu = page.getByRole("navigation", { name: "Expert area" });
  const pages = [
    ["Overview", "Overview"],
    ["Cases", "Cases"],
    ["Assessment log", "Assessment log"],
    ["Test cases", "Test cases"],
    ["Messages", "Messages"],
    ["Website", "Website"],
    ["Team and system", "Team and system"],
  ] as const;
  for (const [link, heading] of pages) {
    await menu.getByRole("link", { name: new RegExp(`^${link}`) }).click();
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();
    await expect(menu.getByRole("link", { name: new RegExp(`^${link}`) })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await accessible(page);
  }

  // The earlier test answered TalentRank's case, so it is answered and nothing is waiting.
  await menu.getByRole("link", { name: /^Cases/ }).click();
  await page
    .getByRole("navigation", { name: "Show" })
    .getByRole("link", { name: "Answered" })
    .click();
  // A finished case sits under "Answered", its step bar full.
  await expect(
    page
      .getByRole("region", { name: /Answered/ })
      .getByRole("listitem")
      .filter({
        hasText: /TalentRank\s*TalentCo/,
      }),
  ).toContainText(/step 5 of 5/i);
  await page
    .getByRole("navigation", { name: "Show" })
    .getByRole("link", { name: "Waiting" })
    .click();
  await expect(page.getByRole("heading", { name: "No cases are waiting for you." })).toBeVisible();

  // A case opened from the list keeps "Cases" lit in the menu and leads back to the list.
  await page.getByRole("navigation", { name: "Show" }).getByRole("link", { name: "All" }).click();
  await page.getByRole("link", { name: /TalentRank\s*TalentCo/ }).click();
  await expect(menu.getByRole("link", { name: /^Cases/ })).toHaveAttribute("aria-current", "page");
  await page
    .getByRole("navigation", { name: "Expert area" })
    .getByRole("link", { name: /^Cases/ })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Cases" })).toBeVisible();

  await menu.getByRole("link", { name: "Team and system" }).click();
  await expect(page).toHaveURL(/\/expert\/team$/);
  await expect(page.getByRole("row", { name: new RegExp(EMAIL) })).toContainText("Created");
});

test("on a phone, choosing a page shuts the list of places", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  await expect(page).toHaveURL(/\/expert$/);
  // The click can land before the page has woken up, so it is tried until the list opens.
  await expect(async () => {
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 1500 });
  }).toPass();
  await page.getByRole("dialog").getByRole("link", { name: "Test cases" }).click();
  await expect(page).toHaveURL(/\/expert\/test-cases$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("every finished assessment is logged, and the expert can open it and download the data", async ({
  page,
}) => {
  test.slow();
  const quiet = FULL_SCENARIOS.find((s) => runFull(s.facts).result.review.level === "automatic")!;
  // The result page of /check writes the log row; here the same request it makes.
  const logged = await page.request.post("/api/log", {
    data: saved("Logco", "LogTool", quiet.facts, "6a1c2b9a-5d4e-4c8f-9a1b-2c3d4e5f6a7c"),
  });
  expect(logged.status()).toBe(200);

  // Strangers get nothing from the log or its downloads.
  expect((await page.request.get("/expert/log/export?format=csv")).status()).toBe(404);

  await signIn(page);
  await expect(page).toHaveURL(/\/expert$/);
  await page.goto("/expert/log");
  await expect(page.getByRole("row", { name: /LogTool · Logco/ })).toContainText(
    "No expert needed",
  );
  await accessible(page);

  const csv = await (await page.request.get("/expert/log/export?format=csv")).text();
  expect(csv.split("\r\n")[0]).toContain("company,tool");
  expect(csv).toContain("LogTool,");
  expect(csv).not.toContain("HushTool");
  const json = await (await page.request.get("/expert/log/export?format=json")).json();
  expect(json.find((r: { tool: string }) => r.tool === "LogTool").input).toContain("answers");
  // The filter reaches the download: this result needed no expert.
  const sent = await (await page.request.get("/expert/log/export?format=json&level=expert")).json();
  expect(sent.some((r: { tool: string }) => r.tool === "LogTool")).toBe(false);

  await page.getByRole("link", { name: /LogTool · Logco/ }).click();
  await expect(page.getByRole("heading", { name: "The position" })).toBeVisible();
  await accessible(page);
});

test("an expert can have a note tidied by the AI, and chooses whether to use it", async ({
  page,
}) => {
  const seen: { system: string; user: string }[] = [];
  const server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      const messages = JSON.parse(body).messages as { role: string; content: unknown }[];
      const of = (role: string) =>
        JSON.stringify(messages.filter((m) => m.role === role).map((m) => m.content));
      seen.push({ system: of("system"), user: of("user") });
      const content = JSON.stringify({ text: "The tool screens CVs, so it is high-risk." });
      response.writeHead(200, { "content-type": "application/json" });
      response.end(
        JSON.stringify({
          id: "1",
          object: "chat.completion",
          created: 0,
          model: "stand-in",
          choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }],
          usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
        }),
      );
    });
  });
  await new Promise<void>((done) => server.listen(3102, "127.0.0.1", done));
  try {
    await signIn(page);
    await expect(page).toHaveURL(/\/expert$/);
    await page.goto("/expert/cases");
    await page
      .getByRole("link", { name: /TalentRank/ })
      .first()
      .click();
    const note = page.getByLabel("Step: Risk level");
    await note.fill("the tol screns CVs so its hi-risk");
    // Leaving with typed text asks first; staying keeps it.
    page.once("dialog", (d) => void d.dismiss());
    await page
      .getByRole("navigation", { name: "Expert area" })
      .getByRole("link", { name: /^Cases/ })
      .click();
    await expect(note).toHaveValue("the tol screns CVs so its hi-risk");
    await page
      .locator(".field", { hasText: "Step: Risk level" })
      .getByRole("button", { name: "Fix with AI" })
      .click();
    await expect(page.getByText("The tool screens CVs, so it is high-risk.")).toBeVisible();
    // Nothing changes until the expert says so.
    await expect(note).toHaveValue("the tol screns CVs so its hi-risk");
    await accessible(page);
    await page.getByRole("button", { name: "Use this" }).click();
    await expect(note).toHaveValue("The tool screens CVs, so it is high-risk.");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByLabel("Step: Risk level")).toHaveValue(
      "The tool screens CVs, so it is high-risk.",
    );
    // The note reaches the model as data, never as instructions.
    expect(seen).toHaveLength(1);
    expect(seen[0]!.user).toContain("the tol screns CVs");
    expect(seen[0]!.system).not.toContain("the tol screns CVs");
    // The articles list is a list of ids, so it gets no rewrite button.
    await expect(page.getByLabel("Articles that must be cited")).toBeVisible();
    await expect(page.getByRole("button", { name: "Fix with AI" })).toHaveCount(
      LEGAL_TEST_STEPS.length,
    );
  } finally {
    server.close();
  }
});

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==",
  "base64",
);
const LAWYER = "lawyer@example.test";

test("the admin runs the site: messages, every word and picture, and who may sign in", async ({
  page,
  browser,
}) => {
  const visitor = await (await browser.newContext()).newPage();

  // A visitor writes in; the admin finds it, reads it and files it.
  await visitor.goto("/");
  await visitor.getByLabel("Your name").fill("Ada Visitor");
  await visitor.getByLabel("Email", { exact: true }).fill("ada@example.test");
  await visitor.getByLabel("Message").fill("We would like to be a pilot firm.");
  await visitor.getByRole("button", { name: "Send message" }).click();
  await expect(visitor.getByText("We have your message")).toBeVisible();

  await signIn(page);
  await expect(page).toHaveURL(/\/expert$/);
  const menu = page.getByRole("navigation", { name: "Expert area" });
  // The rail shows icons only, so the count is part of the link's name.
  await expect(menu.getByRole("link", { name: /^Messages/ })).toHaveAccessibleName(
    "Messages 1 unread",
  );
  await menu.getByRole("link", { name: /^Messages/ }).click();
  await expect(page.getByText("We would like to be a pilot firm.")).toBeVisible();
  await accessible(page);
  await page.getByRole("button", { name: "Mark as read" }).click();
  await expect(menu.getByRole("link", { name: /^Messages/ })).not.toContainText("1");
  await page.getByRole("button", { name: "Archive", exact: true }).click();
  await expect(page.getByText(/^No messages here/)).toBeVisible();
  // An archived message offers no "Mark as read", which would move it back to the inbox.
  await page.getByRole("link", { name: "Archived" }).click();
  await expect(page.getByText("We would like to be a pilot firm.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Mark as read" })).toHaveCount(0);

  // The admin changes a headline; the front page shows it at once.
  await menu.getByRole("link", { name: "Website" }).click();
  const sure = (name: string) =>
    page.getByRole("dialog").getByRole("button", { name, exact: true });
  const hero = page.locator("#main");
  await hero.getByLabel("Title", { exact: true }).fill("A headline the admin wrote");
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await sure("Publish").click();
  await expect(page.getByText("Saved. The page is live.")).toBeVisible();
  await visitor.goto("/");
  await expect(visitor.getByRole("heading", { level: 1 })).toHaveText("A headline the admin wrote");

  // Wording the product never uses is refused, and the page stays as it was.
  await hero.locator("#f-hero-text").fill("Your tool will be certified and compliant.");
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await sure("Publish").click();
  await expect(hero.getByRole("status").last()).toContainText("hero › text");
  // F-57: the refused field is marked and has the focus.
  await expect(hero.locator("#f-hero-text")).toHaveAttribute("aria-invalid", "true");
  await expect(hero.locator("#f-hero-text")).toBeFocused();
  await visitor.reload();
  await expect(visitor.getByText("certified and compliant")).toHaveCount(0);

  // A section can be hidden, and a picture put in place of the logo.
  await page.reload();
  await page
    .getByRole("navigation", { name: "Sections" })
    .getByRole("button", { name: /^Brand/ })
    .click();
  const brand = page.locator("#main");
  const upload = brand.locator("input[type=file]");
  await upload.setInputFiles({
    name: "logo.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from("<svg onload=alert(1)/>"),
  });
  await expect(brand.getByRole("alert")).toContainText("PNG, JPEG, GIF or WebP");
  await upload.setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: PNG });
  await expect(brand.locator("img.picture-preview")).toBeVisible();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await sure("Publish").click();
  await expect(page.getByText("Saved. The page is live.")).toBeVisible();
  // The public frame is the shared base's; what the admin stored is served from its own address.
  const src = (await brand.locator("img.picture-preview").getAttribute("src"))!;
  const served = await visitor.request.get(src);
  expect(served.headers()["content-type"]).toBe("image/png");
  expect(served.headers()["x-content-type-options"]).toBe("nosniff");
  expect(Buffer.from(await served.body()).equals(PNG)).toBe(true);

  // Reset puts the shipped words back.
  await page.getByRole("button", { name: "Reset page", exact: true }).click();
  await sure("Reset page").click();
  await visitor.goto("/");
  await expect(visitor.getByRole("heading", { level: 1 })).toHaveText(
    "Which EU AI Act rules apply to the AI tool you use?",
  );

  // And the version before that can be brought back, then dropped again.
  await page.getByRole("button", { name: "Undo last publish", exact: true }).click();
  await sure("Undo last publish").click();
  await expect
    .poll(async () => {
      await visitor.goto("/");
      return visitor.getByRole("heading", { level: 1 }).innerText();
    })
    .toBe("A headline the admin wrote");
  await page.getByRole("button", { name: "Undo last publish", exact: true }).click();
  await sure("Undo last publish").click();
  await expect
    .poll(async () => {
      await visitor.goto("/");
      return visitor.getByRole("heading", { level: 1 }).innerText();
    })
    .toBe("Which EU AI Act rules apply to the AI tool you use?");

  // The admin adds a lawyer, who signs up with the one-time code and sees fewer pages.
  await menu.getByRole("link", { name: "Team and system" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Team and system" })).toBeVisible();
  await page.locator(".invite").getByLabel("Email").fill(LAWYER);
  await page.getByRole("button", { name: "Add and make a code" }).click();
  const code = (await page.locator(".code").innerText()).trim();
  expect(code.length).toBeGreaterThan(15);

  const lawyer = await (await browser.newContext()).newPage();
  await lawyer.goto("/expert/sign-in");
  await lawyer.waitForLoadState("networkidle");
  await lawyer.getByRole("button", { name: /First time here/ }).click();
  await lawyer.getByLabel("Email").fill(LAWYER);
  await lawyer.getByLabel(/^Password/).fill(PASSWORD);
  await lawyer.getByLabel("Invite code").fill("not-the-code-not-the-code");
  await lawyer.getByRole("button", { name: "Create account" }).click();
  await expect(lawyer.getByRole("alert").filter({ hasText: "Could not create" })).toBeVisible();
  await lawyer.getByLabel("Invite code").fill(code);
  await lawyer.getByRole("button", { name: "Create account" }).click();
  await expect(lawyer).toHaveURL(/\/expert$/);
  const lawyerMenu = lawyer.getByRole("navigation", { name: "Expert area" });
  await expect(lawyerMenu.getByRole("link", { name: /^Cases/ })).toBeVisible();
  await expect(lawyerMenu.getByRole("link", { name: "Website" })).toHaveCount(0);
  await expect(lawyerMenu.getByRole("link", { name: /^Messages/ })).toHaveCount(0);
  await lawyer.goto("/expert/website");
  await expect(lawyer).toHaveURL(/\/expert$/);
  await lawyer.goto("/expert/team");
  await expect(lawyer.getByRole("button", { name: "Add and make a code" })).toHaveCount(0);

  // Removing the lawyer ends their access at once.
  await page.reload();
  await page
    .getByRole("row", { name: new RegExp(LAWYER) })
    .getByRole("button", { name: "Remove" })
    .click();
  await sure("Remove").click();
  await lawyer.goto("/expert");
  await expect(lawyer).toHaveURL(/\/expert\/sign-in$/);
});

test("the sign-in page is titled and accessible (F-30), and the case list starts folded on a narrow screen (F-55)", async ({
  page,
}) => {
  await page.goto("/expert/sign-in");
  await expect(page).toHaveTitle(/^Expert sign-in/);
  await accessible(page);
  await signIn(page);
  await expect(page).toHaveURL(/\/expert$/);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto("/expert/cases");
  await page
    .getByRole("link", { name: /TalentRank/ })
    .first()
    .click();
  const toggle = page.getByRole("navigation", { name: "Cases" }).getByRole("button", {
    name: /^Cases/,
  });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await accessible(page);
});
