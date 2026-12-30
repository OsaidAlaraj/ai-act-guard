// T-058: opt in to law-change notices, trigger them, turn them off; a contact message mails the owner.
import { expect, test } from "@playwright/test";
import { signInWithSavedReport } from "./account-session";

const SECRET = { authorization: "Bearer test-only-cron-secret-123456" };

test("a customer asks for notices, gets one, and turns them off from the mail", async ({
  page,
  request,
}) => {
  const email = `eve-${Date.now()}@example.test`;
  const mail = async (to: string) => {
    const found = await request.get(`/api/account/test-mail?to=${encodeURIComponent(to)}`);
    return found.ok() ? ((await found.json()) as { text: string }).text : "";
  };
  await signInWithSavedReport(page, email);

  await page.goto("/account/settings");
  const box = page.getByRole("checkbox", { name: /Email me when a change/ });
  await expect(box).not.toBeChecked();
  await box.check();
  await page.getByRole("button", { name: "Save choice" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Email notices are on." })).toBeVisible();

  // Test mode only: the saved report now looks older than today's content.
  expect(
    (await page.request.post("/api/account/test-seed", { data: { version: "2026.09" } })).ok(),
  ).toBe(true);
  expect((await request.get("/api/cron/law-notices")).status()).toBe(401);
  const run = async () =>
    (await request.get("/api/cron/law-notices", { headers: SECRET })).json() as Promise<unknown>;
  expect(await run()).toMatchObject({ sent: 1, failed: 0 });
  expect(await run()).toMatchObject({ sent: 0 });

  await page.goto(/https?:\/\/\S+\/account\/unsubscribe\?token=\S+/.exec(await mail(email))![0]);
  await page.getByRole("button", { name: "Turn off these emails" }).click();
  await expect(page.getByRole("status").filter({ hasText: "now off" })).toBeVisible();
  await page.goto("/account/settings");
  await expect(box).not.toBeChecked();
});

test("a contact message tells the owner, with nothing the visitor typed", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const sent = await page.evaluate(async () =>
    (
      await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "Invented Visitor",
          email: "visitor@example.test",
          message: "An invented question",
        }),
      })
    ).json(),
  );
  expect(sent).toEqual({ ok: true });
  await expect
    .poll(async () => {
      const found = await request.get("/api/account/test-mail?to=owner%40example.test");
      return found.ok() ? await found.text() : "";
    })
    .toContain("/expert/messages");
  const found = await request.get("/api/account/test-mail?to=owner%40example.test");
  expect(await found.text()).not.toMatch(/Invented|visitor@/);
});
