import { caseStore, messageStore } from "@aag/db";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { currentExpert, database } from "../../../server/expert";
import { inState } from "../case-state";
import { ConsoleNav } from "../ConsoleNav";
import "../console.css";

export const metadata = { title: "Expert area", robots: { index: false, follow: false } };

/** Every expert page except sign-in: the navigation, and the check that someone is signed in. */
export default async function ConsoleLayout({ children }: { children: ReactNode }) {
  const expert = await currentExpert();
  if (!expert) redirect("/expert/sign-in");
  const db = await database();
  const held = await inState(caseStore(db));
  const unread = expert.role === "admin" ? await messageStore(db).unread() : 0;
  return (
    <div className="console">
      <ConsoleNav
        email={expert.email}
        role={expert.role}
        waiting={held.filter((c) => !c.done).length}
        unread={unread}
      />
      <main className="console-main">{children}</main>
    </div>
  );
}
