import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  findBannedWording,
  FULL_SCENARIOS,
  LEGAL_TEST_STEPS,
  parseTestCase,
  runFull,
} from "../packages/engine/src/index";
import { createServer } from "node:http";
import { answerAll, begin } from "./answering";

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

async function signIn(page: Page, code?: string) {
  await page.goto("/expert/sign-in");
  if (code) await page.getByRole("button", { name: /First time here/ }).click();
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  if (code) await page.getByLabel("Invite code").fill(code);
  await page.getByRole("button", { name: code ? "Create account" : "Sign in" }).click();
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

test("an escalated result reaches the queue, and the expert's answer is kept", async ({
  page,
  browser,
}) => {
  test.slow(); // two people, two browsers and several axe passes: well over the default 30 seconds
  const customer = await (await browser.newContext()).newPage();
  await customer.goto("/check");
  await begin(customer, "TalentCo", "TalentRank");
  await answerAll(customer, H2.facts);
  await customer.getByRole("button", { name: "Looks right, show my result" }).click();
  // Nothing goes to the experts until they say so.
  await customer.getByRole("tab", { name: "Ask a lawyer" }).click();
  await expect(customer.getByText("An expert reads your case. Nobody contacts you.")).toBeVisible();
  await customer.getByRole("button", { name: "Send it to be checked" }).click();
  await expect(customer.getByText("Sent to be checked.")).toBeVisible();
  // They ask for a person: one address, one click, and the button says it is done.
  await customer.getByLabel("Your email").fill("talent@example.test");
  await customer.getByRole("button", { name: /^Talk to / }).click();
  await expect(customer.getByText("We have your request.")).toBeVisible();

  await signIn(page, INVITE);
  await expect(page).toHaveURL(/\/expert$/);
  await accessible(page);
  // One check is one case, however often it was sent.
  await expect(page.getByRole("link", { name: /TalentRank\s*TalentCo/ })).toHaveCount(1);
  await page
    .getByRole("link", { name: /TalentRank\s*TalentCo/ })
    .first()
    .click();
  await expect(page.getByRole("heading", { name: "Why it was sent" })).toBeVisible();
  await expect(page.getByRole("link", { name: "talent@example.test" })).toBeVisible();

  // A changed answer updates that case and says which question moved.
  // On the result an answer is changed from a rule that rests on it: open the rules until one does.
  await customer.getByRole("tab", { name: "Rules" }).click();
  const change = customer.getByRole("button", { name: /^Change answer: / }).first();
  for (const rule of await customer.locator(".rules-list li > button:visible").all()) {
    if (await change.isVisible()) break;
    await rule.click();
  }
  const question = (await change.getAttribute("aria-label"))!.replace(/^Change answer: /, "");
  await change.click();
  await customer.locator("form.ask label:has(input:not(:checked))").first().click();
  await customer.locator("form.ask").getByRole("button", { name: "Continue" }).click();
  await customer.getByRole("tab", { name: /^Ask (a lawyer|an expert)/ }).click();
  await expect(customer.getByText("Sent to be checked.")).toBeVisible();
  // The update travels in the background, so reload until the expert's page shows it.
  await expect(async () => {
    await page.reload();
    await expect(page.getByText(`changed: ${question}`, { exact: false })).toBeVisible({
      timeout: 2000,
    });
  }).toPass({ timeout: 20000 });
  await accessible(page);
  await page.getByLabel("Expected role").selectOption("provider");
  await page.getByRole("button", { name: "Save answer" }).click();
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
  // The public header of a signed-in expert shows the console and no "Sign in".
  await page.goto("/");
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "Expert console" })).toBeVisible();
  await expect(header.getByRole("link", { name: "Sign in" })).toHaveCount(0);
  await page.goBack();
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
  await expect(page.locator("#main").getByRole("status")).toHaveText("Saved.");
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
  const show = page.getByRole("group", { name: "Show" });
  await show.locator("label", { hasText: /^Answered/ }).click();
  // A finished case sits under "Answered", its step bar full.
  await expect(page.locator("li.crow").filter({ hasText: /TalentRank\s*TalentCo/ })).toContainText(
    "step 5 of 5",
  );
  await show.locator("label", { hasText: /^Waiting/ }).click();
  await expect(page.getByRole("heading", { name: "Your desk is clear." })).toBeVisible();

  // A case opened from the list keeps "Cases" lit in the menu and leads back to the list.
  await show.locator("label", { hasText: /^All/ }).click();
  await page.getByRole("link", { name: /TalentRank\s*TalentCo/ }).click();
  await expect(menu.getByRole("link", { name: /^Cases/ })).toHaveAttribute("aria-current", "page");
  await page
    .getByRole("navigation", { name: "Expert area" })
    .getByRole("link", { name: /^Cases/ })
    .click();
  await expect(page.getByRole("heading", { level: 1, name: "Cases" })).toBeVisible();

  await menu.getByRole("link", { name: "Team and system" }).click();
  await expect(page.getByRole("row", { name: new RegExp(EMAIL) })).toContainText("Created");
});

test("on a phone, choosing a page shuts the list of places", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signIn(page);
  await expect(page).toHaveURL(/\/expert$/);
  await page.getByRole("button", { name: "Menu" }).click();
  await page.getByRole("dialog").getByRole("link", { name: "Test cases" }).click();
  await expect(page).toHaveURL(/\/expert\/test-cases$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("every finished assessment is logged, and the expert can open it and download the data", async ({
  page,
  browser,
}) => {
  test.slow(); // two whole checks, then the expert's pages
  const quiet = FULL_SCENARIOS.find((s) => runFull(s.facts).result.review.level === "automatic")!;
  const customer = await (await browser.newContext()).newPage();
  await customer.goto("/check");
  await begin(customer, "Logco", "LogTool");
  await answerAll(customer, quiet.facts);
  await customer.getByRole("button", { name: "Looks right, show my result" }).click();
  await expect(customer.getByRole("heading", { name: /rules apply to LogTool/ })).toBeVisible();
  await expect(customer.getByText("Sent to be checked.")).toHaveCount(0);

  // A person who unticks the box leaves no copy.
  const private_ = await (await browser.newContext()).newPage();
  await private_.goto("/check");
  await begin(private_, "Hushco", "HushTool");
  await answerAll(private_, quiet.facts);
  await private_.locator("label.tick", { hasText: "Let our experts keep a copy" }).click();
  await private_.getByRole("button", { name: "Looks right, show my result" }).click();
  await expect(private_.getByRole("heading", { name: /rules apply to HushTool/ })).toBeVisible();

  // Strangers get nothing from the log or its downloads.
  expect((await page.request.get("/expert/log/export?format=csv")).status()).toBe(404);

  await signIn(page);
  await expect(page).toHaveURL(/\/expert$/);
  await page.goto("/expert/log");
  await expect(page.getByRole("row", { name: /LogTool/ })).toContainText("No expert needed");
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

  await page
    .getByRole("link", { name: /LogTool/ })
    .first()
    .click();
  await expect(page.getByRole("heading", { name: "At a glance" })).toBeVisible();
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
    await page.goto("/expert/cases?show=all");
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
    await page.getByRole("button", { name: /^Fix with AI.*Step: Risk level/ }).click();
    await expect(page.getByText("The tool screens CVs, so it is high-risk.")).toBeVisible();
    // Nothing changes until the expert says so.
    await expect(note).toHaveValue("the tol screns CVs so its hi-risk");
    await accessible(page);
    await page.getByRole("button", { name: "Use this" }).click();
    await expect(note).toHaveValue("The tool screens CVs, so it is high-risk.");
    await page.getByRole("button", { name: "Save answer" }).click();
    await expect(page.getByLabel("Step: Risk level")).toHaveValue(
      "The tool screens CVs, so it is high-risk.",
    );
    // The note reaches the model as data, never as instructions.
    expect(seen).toHaveLength(1);
    expect(seen[0]!.user).toContain("the tol screns CVs");
    expect(seen[0]!.system).not.toContain("the tol screns CVs");
    // The articles list is a list of ids, so it gets no rewrite button.
    await expect(page.getByLabel("Articles that must be cited")).toBeVisible();
    await expect(page.getByRole("button", { name: /^Fix with AI/ })).toHaveCount(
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
  await expect(menu.getByRole("link", { name: /^Messages/ })).toContainText("1");
  await menu.getByRole("link", { name: /^Messages/ }).click();
  await expect(page.getByText("We would like to be a pilot firm.")).toBeVisible();
  await accessible(page);
  await page.getByRole("button", { name: "Mark as read" }).click();
  await expect(menu.getByRole("link", { name: /^Messages/ })).not.toContainText("1");
  await page.getByRole("button", { name: /^Archive the message/ }).click();
  await expect(page.getByText("We would like to be a pilot firm.")).toHaveCount(0);
  // An archived message offers no "Mark as read", which would move it back to the inbox.
  await page.locator("label", { hasText: /^Archived/ }).click();
  await expect(page.getByText("We would like to be a pilot firm.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Mark as read" })).toHaveCount(0);

  // The admin changes a headline; the front page shows it at once.
  await menu.getByRole("link", { name: "Website" }).click();
  const sections = page.getByRole("navigation", { name: "Sections" });
  const publish = async () => {
    await page.getByRole("button", { name: "Save and publish" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Publish", exact: true }).click();
  };
  const openSection = (name: RegExp, heading: string) =>
    // A click before the page has taken over is lost, so click until the section shows.
    expect(async () => {
      await sections.getByRole("button", { name }).click();
      await expect(page.getByRole("heading", { level: 2, name: heading, exact: true })).toBeVisible(
        {
          timeout: 800,
        },
      );
    }).toPass();
  await openSection(/^Hero/, "Hero");
  await page.getByLabel("Title", { exact: true }).fill("A headline the admin wrote");
  await publish();
  await expect(page.getByText("Published. The page is live.").first()).toBeVisible();
  await visitor.goto("/");
  await expect(visitor.getByRole("heading", { level: 1 })).toHaveText("A headline the admin wrote");
  await expect(visitor.getByRole("heading", { level: 1 })).not.toHaveClass(/t-(large|small)/);

  // The admin makes that heading Large: the public heading gets the fixed class, and nothing else changes.
  await page.getByLabel("Text size on the page").selectOption("large");
  await publish();
  await expect(page.getByText("Published. The page is live.").first()).toBeVisible();
  await visitor.goto("/");
  await expect(visitor.getByRole("heading", { level: 1 })).toHaveClass(/t-large/);

  // Wording the product never uses is refused, and the page stays as it was.
  await page.locator("#f-hero-text").fill("Your tool will be certified and compliant.");
  await publish();
  await expect(page.locator(".site-save [role=alert]")).toContainText("hero › text");
  await visitor.reload();
  await expect(visitor.getByText("certified and compliant")).toHaveCount(0);

  // A picture can be put in place of the logo.
  await page.reload();
  await openSection(/^Brand/, "Brand");
  const brand = page.locator(".picture");
  const upload = brand.locator("input[type=file]");
  await upload.setInputFiles({
    name: "logo.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from("<svg onload=alert(1)/>"),
  });
  await expect(brand.getByRole("alert")).toContainText("PNG, JPEG, GIF or WebP");
  await upload.setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: PNG });
  await expect(brand.locator("img.picture-preview")).toBeVisible();
  await publish();
  await expect(page.getByText("Published. The page is live.").first()).toBeVisible();
  await visitor.goto("/");
  const logo = visitor.locator(".bar img.wordmark-img").first();
  await expect(logo).toBeAttached();
  const src = (await logo.getAttribute("src"))!;
  const served = await visitor.request.get(src);
  expect(served.headers()["content-type"]).toBe("image/png");
  expect(served.headers()["x-content-type-options"]).toBe("nosniff");
  expect(Buffer.from(await served.body()).equals(PNG)).toBe(true);

  // Reset puts the shipped words back.
  await page.getByRole("button", { name: "Reset to shipped words" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Reset page" }).click();
  await visitor.goto("/");
  await expect(visitor.getByRole("heading", { level: 1 })).toHaveText(
    "Which EU AI Act rules apply to the AI tool you use?",
  );
  await expect(visitor.locator(".bar img.wordmark-img")).toHaveCount(0);
  await expect(visitor.getByRole("heading", { level: 1 })).not.toHaveClass(/t-large/);

  // And the version before that can be brought back, then dropped again.
  await page.getByRole("button", { name: "Undo last publish" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Undo last publish" }).click();
  await expect
    .poll(async () => {
      await visitor.goto("/");
      return visitor.getByRole("heading", { level: 1 }).innerText();
    })
    .toBe("A headline the admin wrote");
  await page.getByRole("button", { name: "Undo last publish" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Undo last publish" }).click();
  await expect
    .poll(async () => {
      await visitor.goto("/");
      return visitor.getByRole("heading", { level: 1 }).innerText();
    })
    .toBe("Which EU AI Act rules apply to the AI tool you use?");

  // The admin adds a lawyer, who signs up with the one-time code and sees fewer pages.
  await menu.getByRole("link", { name: "Team and system" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Team and system" })).toBeVisible();
  await page.locator(".people-add").getByLabel("Invite a person: their email").fill(LAWYER);
  await page.getByRole("button", { name: "Send invite" }).click();
  // The code goes by email, not onto the screen.
  await expect(page.getByText(`Invite sent to ${LAWYER}`)).toBeVisible();
  await expect(page.locator(".code")).toHaveCount(0);
  const mailed = await page.request.get(`/api/account/test-mail?to=${encodeURIComponent(LAWYER)}`);
  const mail = (await mailed.json()) as { text: string; html?: string };
  expect(mail.html).toContain("Open expert sign-in");
  const code = /one-time code:\n\n(\S+)/.exec(mail.text)![1]!;
  expect(code.length).toBeGreaterThan(15);

  const lawyer = await (await browser.newContext()).newPage();
  await lawyer.goto("/expert/sign-in");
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
  await expect(lawyer.getByRole("button", { name: "Send invite" })).toHaveCount(0);

  // Someone with no code asks for an invite on the sign-in page; only the admin sees it, under its own view.
  const asker = await (await browser.newContext()).newPage();
  await asker.goto("/expert/sign-in");
  await asker.getByRole("button", { name: /First time here/ }).click();
  await asker.getByText("No code? Request an invite").click();
  const ask = asker.locator("details.request");
  await ask.getByLabel("Contact address").fill("hopeful@example.test");
  await ask.getByLabel("Why do you want to join? (optional)").fill("I review AI contracts.");
  await ask.getByRole("button", { name: "Request invite" }).click();
  await expect(
    asker.getByText("Thanks. If an admin approves, you will get an email with a one-time code."),
  ).toBeVisible();
  await page.goto("/expert/messages?show=invites");
  const row = page.locator("li.msg", { hasText: "hopeful@example.test" });
  await expect(row).toContainText("I review AI contracts.");
  await expect(row.getByRole("link", { name: /Send invite/ })).toHaveAttribute(
    "href",
    /\/expert\/team\?invite=hopeful%40example\.test/,
  );
  await page.goto("/expert/messages");
  await expect(page.locator("li.msg", { hasText: "hopeful@example.test" })).toHaveCount(0);
  await page.goto("/expert/team");

  // Removing the lawyer ends their access at once.
  await page.reload();
  page.once("dialog", (d) => void d.accept());
  await page
    .getByRole("row", { name: new RegExp(LAWYER) })
    .getByRole("button", { name: "Remove" })
    .click();
  await lawyer.goto("/expert");
  await expect(lawyer).toHaveURL(/\/expert\/sign-in$/);
});
