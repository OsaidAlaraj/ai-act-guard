// T-047: a customer asks for a lawyer from a to-do; the case is followed in the dashboard and in
// the expert console. Invented company; mail stays in memory (test mode); no payment anywhere.
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { findBannedWording, FULL_SCENARIOS, runFull } from "../packages/engine/src/index";
import { answerAll, begin } from "./answering";

const EXPERT = "expert@example.test";
const PASSWORD = "test-password-123";
const INVITE = "test-invite-code";
// Stays automatic, so the check does not also open a case in the old expert queue.
const QUIET = FULL_SCENARIOS.find((s) => runFull(s.facts).result.review.level === "automatic")!;
const PORT = process.env.E2E_PORT ?? "3100";
const LINK = /http:\/\/localhost:\d+\/account\/open\?token=\S+/;
const ORIGIN = `http://localhost:${PORT}`;

test.describe.configure({ mode: "serial" });

/** Opens the sign-in link mailed to this address (the account exists once a report is saved). */
async function openLink(page: Page, email: string) {
  const mail = await expect
    .poll(async () =>
      (await page.request.get(`/api/account/test-mail?to=${encodeURIComponent(email)}`)).status(),
    )
    .toBe(200)
    .then(() => page.request.get(`/api/account/test-mail?to=${encodeURIComponent(email)}`));
  const link = LINK.exec(((await mail.json()) as { text: string }).text)![0];
  await page.goto(link);
  await page.getByRole("button", { name: "Open my saved reports" }).click();
  await expect(page.getByText(`Signed in as ${email}`)).toBeAttached();
}

async function toReport(page: Page) {
  await page.goto("/check");
  await begin(page, "Harbor Mill Foods", "Order Helper");
  await answerAll(page, QUIET.facts);
  await page.getByRole("button", { name: "Looks right, show my result" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/rules apply to/);
}

/** A new customer: finishes a check, saves it with an address, opens the link, reopens the report. */
async function customerAtTodo(page: Page, email: string) {
  await toReport(page);
  await page.getByRole("button", { name: "Save to my account" }).click();
  await page.getByLabel("Your email, to open your reports later").fill(email);
  await page.getByRole("button", { name: "Save to my account" }).click();
  await expect(page.locator(".keep").filter({ hasText: "We sent a sign-in link" })).toBeVisible();
  await openLink(page, email);
  await page.getByRole("button", { name: /^Open the report about Order Helper/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/rules apply to/);
  await page.getByRole("tab", { name: /To do/ }).click();
}

async function expertPage(browser: Browser): Promise<Page> {
  const context = await browser.newContext();
  // Created once by whichever spec runs first; later calls are refused and that is fine.
  await context.request.post("/api/auth/sign-up/email", {
    headers: { "x-invite-code": INVITE, origin: ORIGIN },
    data: { email: EXPERT, password: PASSWORD, name: EXPERT },
  });
  const page = await context.newPage();
  await page.goto("/expert/sign-in");
  await page.getByLabel("Email").fill(EXPERT);
  await page.getByLabel(/^Password/).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL((url) => !url.pathname.endsWith("/sign-in"));
  return page;
}

const pdf = (text: string) => ({
  name: "vendor-terms.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from(`%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n% ${text}\n%%EOF`),
});

const REPLY_SUBJECT = "New reply to your Brightline help request";

test("a customer asks for help on a to-do; the expert replies; the customer is told", async ({
  page,
  browser,
}) => {
  test.slow();
  const email = `help-${Date.now()}@example.test`;
  await customerAtTodo(page, email);

  // The choices are this report's own to-dos plus "Something else". The screen groups them by
  // lane, so the order is compared as a set; the order itself is checked in help-request.test.ts.
  const todo = page.locator(".todo-b").first();
  const todoTitle = (await todo.locator("h3").innerText()).trim();
  await todo.getByRole("button", { name: /^Get help/ }).click();
  const choices = page.getByRole("combobox", { name: "What do you need help with?" });
  const options = (await choices.locator("option").allInnerTexts()).map((t) => t.trim());
  const titles = (await page.locator(".todo-b h3").allInnerTexts()).map((t) => t.trim());
  expect([...options].sort()).toEqual([...titles, "Something else"].sort());
  expect(options.at(-1)).toBe("Something else");
  await expect(choices.locator("option:checked")).toHaveText(todoTitle);
  // The terms are shown, the person is called an expert, and nothing is for sale.
  const dialog = page.getByRole("dialog", { name: "Get help" });
  await expect(dialog).toContainText("request only");
  expect(await dialog.innerText()).not.toMatch(/[€$£]|\bpay(ment)?\b|\bprice\b/i);
  await expect(dialog.locator("input[type=password], input[autocomplete^=cc-]")).toHaveCount(0);
  await page.getByLabel("Anything we should know? (optional)").fill("We use it for order emails.");
  await page.getByLabel("Attach a file (optional)").setInputFiles(pdf("terms"));
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Your request was sent" })).toBeVisible();

  // The case shows in the dashboard as New, with the file the customer attached.
  await page.goto("/account/help");
  await page
    .getByRole("link", { name: /Order Helper at/ })
    .first()
    .click();
  const stage = (who: Page) => who.locator(".stages [aria-current=step]");
  await expect(stage(page)).toHaveText("New");
  await expect(page.getByText("vendor-terms.pdf").first()).toBeVisible();
  const caseUrl = page.url();
  // Text is text, never markup.
  const evil = '<img src=x onerror="window.pwned=1"> hello';
  await page.getByLabel("Your message").fill(evil);
  await page.getByRole("button", { name: "Send message" }).click();
  // Wait for the message in the thread: the typed text already sits inside the form's text box.
  await expect(page.locator(".talk-t").getByText(evil)).toBeVisible();
  expect(await page.evaluate(() => (window as { pwned?: number }).pwned)).toBeUndefined();

  // The expert, in another browser, accepts and replies with a file. The customer's address stays private.
  const expert = await expertPage(browser);
  await expert.goto("/expert/help");
  await expert
    .getByRole("link", { name: /Harbor Mill Foods/ })
    .first()
    .click();
  await expect(stage(expert)).toHaveText("New");
  await expect(expert.locator("body")).not.toContainText(email);
  await expert.getByRole("button", { name: "Accept this request" }).click();
  await expect(stage(expert)).toHaveText("Accepted");
  await expert.getByLabel("Add a file").setInputFiles(pdf("draft"));
  await expect(expert.getByText("vendor-terms.pdf").first()).toBeVisible();
  await expert.getByLabel("Your reply").fill("Please send the vendor's data processing terms.");
  await expert.getByRole("button", { name: "Send reply" }).click();
  // The mail goes out before the request answers, so the reply in the thread means it was sent.
  await expect(
    expert.locator(".talk-t").getByText("Please send the vendor's data processing terms."),
  ).toBeVisible();

  // The customer got the reply email: its own subject, a link to the dashboard, none of the words.
  const mail = await page.request.get(`/api/account/test-mail?to=${encodeURIComponent(email)}`);
  const sent = (await mail.json()) as { subject: string; text: string };
  expect(sent.subject).toBe(REPLY_SUBJECT);
  expect(sent.text).toContain(`${ORIGIN}/account`);
  expect(sent.text).not.toContain("token=");
  expect(sent.text).not.toContain("data processing");
  expect(findBannedWording(sent.text)).toEqual([]);

  // The customer reads it and downloads the expert's file as an attachment that cannot run.
  await page.goto(caseUrl);
  await expect(page.getByText("Please send the vendor's data processing terms.")).toBeVisible();
  await expect(page.getByRole("button", { name: /Accept|In progress|Delivered/ })).toHaveCount(0);
  const href = await page
    .getByRole("link", { name: /vendor-terms\.pdf/ })
    .last()
    .getAttribute("href");
  const download = await page.request.get(href!);
  expect(download.status()).toBe(200);
  expect(download.headers()["content-disposition"]).toMatch(/^attachment/);
  expect(download.headers()["x-content-type-options"]).toBe("nosniff");
  expect(download.headers()["content-security-policy"]).toBe("sandbox");

  await expert.getByRole("button", { name: "Mark in progress" }).click();
  await expect(stage(expert)).toHaveText("In progress");
  // Delivering asks first: the customer can send no more.
  await expert.getByRole("button", { name: "Mark delivered" }).click();
  await expert.getByRole("dialog").getByRole("button", { name: "Mark delivered" }).click();
  await expect(stage(expert)).toHaveText("Delivered");
  await page.reload();
  await expect(stage(page)).toHaveText("Delivered");
  await expect(page.getByText(/does not mean/)).toBeVisible();
  expect(findBannedWording(await page.locator("body").innerText())).toEqual([]);
});

test("another customer, a stranger and a customer cookie on expert routes see nothing", async ({
  page,
  browser,
}) => {
  test.slow();
  const ownerPage = await (await browser.newContext()).newPage();
  await customerAtTodo(ownerPage, `owner-${Date.now()}@example.test`);
  await ownerPage
    .locator(".todo-b")
    .first()
    .getByRole("button", { name: /^Get help/ })
    .click();
  await ownerPage.getByLabel("Attach a file (optional)").setInputFiles(pdf("secret"));
  await ownerPage.getByRole("button", { name: "Send request" }).click();
  await expect(
    ownerPage.getByRole("status").filter({ hasText: "Your request was sent" }),
  ).toBeVisible();
  await ownerPage.goto("/account/help");
  await ownerPage
    .getByRole("link", { name: /Order Helper at/ })
    .first()
    .click();
  const caseUrl = ownerPage.url();
  const id = caseUrl.split("/").pop()!;
  const fileHref = await ownerPage
    .getByRole("link", { name: /vendor-terms\.pdf/ })
    .first()
    .getAttribute("href");

  await customerAtTodo(page, `other-${Date.now()}@example.test`);
  // The page streams, so its status is already sent; what matters is that none of it is shown.
  const theirPage = await page.request.get(caseUrl);
  const html = await theirPage.text();
  expect(html).not.toContain("vendor-terms.pdf");
  expect(html).not.toContain("Order Helper at Harbor Mill Foods");
  expect((await page.request.get(`/api/help/${id}/messages`)).status()).toBe(404);
  // Their file, with its real address, from another customer's session.
  expect((await page.request.get(fileHref!)).status()).toBe(404);
  const stranger: BrowserContext = await browser.newContext();
  expect((await stranger.request.get(`/api/help/${id}/messages`)).status()).toBe(401);
  // An expert's cookie is not a customer's: the customer routes still say 401.
  const expert = await expertPage(browser);
  expect((await expert.request.get(`/api/help/${id}/messages`)).status()).toBe(401);
  expect((await expert.request.get(fileHref!)).status()).toBe(401);
  expect((await stranger.request.get(fileHref!)).status()).toBe(401);
  // A customer cannot use the expert routes, whatever the case id.
  const asCustomer = await ownerPage.request.post(`/api/expert-help/${id}/status`, {
    data: { status: "accepted" },
    headers: { origin: ORIGIN },
  });
  expect(asCustomer.status()).toBe(401);
  expect((await ownerPage.request.get("/expert/help", { maxRedirects: 0 })).status()).toBe(307);
});

test("a refused file does not cost the request, and says why", async ({ page }) => {
  await customerAtTodo(page, `files-${Date.now()}@example.test`);
  await page
    .locator(".todo-b")
    .first()
    .getByRole("button", { name: /^Get help/ })
    .click();
  await page.getByLabel("Attach a file (optional)").setInputFiles({
    name: "program.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("MZ not a pdf"),
  });
  await page.getByRole("button", { name: "Send request" }).click();
  // The request is a request only and was sent; the file was not added, and the page says so.
  await expect(page.getByText("Your request was sent")).toBeVisible();
  await expect(page.getByText(/The file was not added.*PDF or Word/)).toBeVisible();
  await page.goto("/account/help");
  await expect(page.getByRole("link", { name: /Order Helper at/ })).toHaveCount(1);
});
