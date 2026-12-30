import { noticeStore } from "@aag/db";
import { redirect } from "next/navigation";
import { currentCustomer } from "../../../server/account";
import { database } from "../../../server/expert";
import { lawNoticesOpen } from "../../../server/law-notices";
import { mailMode } from "../../../server/mail";
import { AccountShell } from "../AccountShell";
import { DeleteAccount } from "../DeleteAccount";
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
    <AccountShell email={customer.email} title="Settings">
      {(notices === "on" || notices === "off") && (
        <p className="notice-bar" role="status">
          {noticesOn ? "Email notices are on." : "Email notices are off."}
        </p>
      )}
      <div className="settings">
        {offerNotices && <LawNotices on={noticesOn} />}
        <section>
          <h2>Address</h2>
          <div>
            <p>{customer.email}</p>
            <p className="hint">Sign-in links go here. A sign-in lasts 30 days on one device.</p>
          </div>
        </section>
        <section>
          <h2>Delete account</h2>
          <div>
            <p>
              This deletes your email, every saved report, and every help request with its messages
              and files. It cannot be undone.
            </p>
            <DeleteAccount />
          </div>
        </section>
      </div>
    </AccountShell>
  );
}
