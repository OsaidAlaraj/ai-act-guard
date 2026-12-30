import { customerStore, helpStore, noticeStore } from "@aag/db";
import { redirect } from "next/navigation";
import { many } from "../../../brightline/words";
import { SESSION_DAYS } from "../../../lib/account-constants";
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
  const db = await database();
  const noticesOn = await noticeStore(db).consent(customer.id);
  // Someone who said yes can always say no, even if sending has since been switched off.
  const offerNotices = noticesOn || lawNoticesOpen();
  const [reports, tools, help] = await Promise.all([
    customerStore(db).reports(customer.id),
    customerStore(db).tools(customer.id),
    helpStore(db).forCustomer(customer.id),
  ]);

  return (
    <AccountShell email={customer.email} title="Settings">
      {(notices === "on" || notices === "off") && (
        <p className="notice-bar" role="status">
          {noticesOn ? "Email notices are on." : "Email notices are off."}
        </p>
      )}
      <div className="settings">
        {offerNotices && <LawNotices on={noticesOn} />}
        <section aria-labelledby="address-h">
          <h2 id="address-h">Address</h2>
          <div>
            <p className="wrap">{customer.email}</p>
            <p className="hint">
              Sign-in links go here. A sign-in lasts {SESSION_DAYS} days on one device.
            </p>
          </div>
        </section>
        <section aria-labelledby="delete-h">
          <h2 id="delete-h">Delete account</h2>
          <div>
            <p>
              Deletes your email and your account with its {many(reports.length, "saved report")},{" "}
              {many(tools.length, "tool")} and {many(help.length, "help request")}, with their
              messages and files. It cannot be undone.
            </p>
            <DeleteAccount />
          </div>
        </section>
      </div>
    </AccountShell>
  );
}
