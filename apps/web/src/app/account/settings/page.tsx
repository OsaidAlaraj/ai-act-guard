import { noticeStore } from "@aag/db";
import { redirect } from "next/navigation";
import { Button } from "../../../components/ui/button";
import { Card } from "../../../components/ui/card";
import { currentCustomer } from "../../../server/account";
import { database } from "../../../server/expert";
import { lawNoticesOpen } from "../../../server/law-notices";
import { mailMode } from "../../../server/mail";
import { AccountShell } from "../AccountShell";
import { LawNotices } from "../LawNotices";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings", robots: { index: false } };

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ notices?: string }>;
}) {
  const customer = mailMode() === "closed" ? undefined : await currentCustomer();
  if (!customer) redirect("/account");
  const { notices } = await searchParams;
  const noticesOn = await noticeStore(await database()).consent(customer.id);
  // Someone who said yes can always say no, even if sending has since been switched off.
  const offerNotices = noticesOn || lawNoticesOpen();

  return (
    <AccountShell email={customer.email}>
      <h1 className="text-[2rem] leading-tight">Settings</h1>
      {(notices === "on" || notices === "off") && (
        <p className="rounded-xl bg-muted px-4 py-3 text-sm" role="status">
          {noticesOn ? "Email notices are on." : "Email notices are off."}
        </p>
      )}
      {offerNotices && <LawNotices on={noticesOn} />}
      <Card className="gap-3 px-5 py-5">
        <h2 className="text-[1.375rem]">Your account</h2>
        <details className="text-sm">
          <summary className="cursor-pointer font-medium">Delete my account</summary>
          <p className="my-3 max-w-prose text-muted-foreground">
            This deletes your email, every saved report, and every help request with its messages
            and files. It cannot be undone.
          </p>
          <form action="/api/account/delete" method="post">
            <Button type="submit" variant="destructive" size="sm">
              Yes, delete my account
            </Button>
          </form>
        </details>
      </Card>
    </AccountShell>
  );
}
