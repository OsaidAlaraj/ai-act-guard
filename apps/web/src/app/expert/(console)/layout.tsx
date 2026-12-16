import { caseStore } from "@aag/db";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { currentExpert, database } from "../../../server/expert";
import { ConsoleNav } from "../ConsoleNav";

export const metadata = { title: "Expert console � AI Act Guard" };

/** Every expert page except sign-in: the navigation, and the check that someone is signed in. */
export default async function ConsoleLayout({ children }: { children: ReactNode }) {
  const expert = await currentExpert();
  if (!expert) redirect("/expert/sign-in");
  const held = await caseStore(await database()).listWithState();
  return (
    <div className="console">
      <ConsoleNav email={expert.email} waiting={held.filter((c) => c.answers === 0).length} />
      <main className="console-main">{children}</main>
    </div>
  );
}
