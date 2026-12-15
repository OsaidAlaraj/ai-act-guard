import { testCaseStore } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentExpert, database } from "../../../server/expert";
import { Head } from "../Head";
import { day } from "../Queue";

export const metadata = { title: "Test cases · AI Act Guard" };

export default async function TestCasesPage() {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  const held = await testCaseStore(await database()).list();
  return (
    <main className="page expert">
      <Head />
      <h1>Test cases</h1>
      <p className="muted">
        Invented cases only. The download holds these and your corrections, for the test runner.
      </p>
      <p>
        <Link href="/expert/test-cases/new">Write a test case</Link>
        {" · "}
        <a href="/expert/export" download>
          Download for the test runner
        </a>
      </p>
      <nav className="queue" aria-label="Test cases">
        <h2>Written ({held.length})</h2>
        {held.length === 0 && <p className="muted">None yet.</p>}
        <ul>
          {held.map((row) => (
            <li key={row.id}>
              <Link href={`/expert/test-cases/${row.id}`}>
                <strong>{row.data.title}</strong>
                <span>
                  {row.data.reference ? "Has a reference answer" : "No reference answer yet"} ·{" "}
                  {day.format(row.updatedAt)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
