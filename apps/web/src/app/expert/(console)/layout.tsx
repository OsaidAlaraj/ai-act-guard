import { caseStore, helpStore, messageStore } from "@aag/db";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { currentExpert, database } from "../../../server/expert";
import { inState } from "../case-state";
import { ConsoleShell } from "../ConsoleShell";
import "../console.css";
import "../desk.css";

export const metadata = { title: "Expert area", robots: { index: false, follow: false } };

/** Every expert page except sign-in: the glass window, and the check that someone is signed in. */
export default async function ConsoleLayout({ children }: { children: ReactNode }) {
  const expert = await currentExpert();
  if (!expert) redirect("/expert/sign-in");
  const db = await database();
  const held = await inState(caseStore(db));
  const unread = expert.role === "admin" ? await messageStore(db).unread() : 0;
  const helpNew = (await helpStore(db).listForExperts()).filter((c) => c.status === "new").length;
  return (
    <ConsoleShell
      email={expert.email}
      role={expert.role}
      waiting={held.filter((c) => !c.done).length}
      helpNew={helpNew}
      unread={unread}
    >
      {children}
    </ConsoleShell>
  );
}
