import { caseStore, messageStore } from "@aag/db";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { currentExpert, database } from "../../../server/expert";
import { ConsoleNav } from "../ConsoleNav";
import "../console.css";

export const metadata = { title: "Expert console", robots: { index: false, follow: false } };

/** Every expert page except sign-in: the navigation, and the check that someone is signed in. */
export default async function ConsoleLayout({ children }: { children: ReactNode }) {
  const expert = await currentExpert();
  if (!expert) redirect("/expert/sign-in");
  const db = await database();
  const held = await caseStore(db).listWithState();
  const unread = expert.role === "admin" ? await messageStore(db).unread() : 0;
  return (
    <div className="console">
      <ConsoleNav
        email={expert.email}
        role={expert.role}
        waiting={held.filter((c) => c.answers === 0).length}
        unread={unread}
      />
      <main className="console-main">{children}</main>
    </div>
  );
}
