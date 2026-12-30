import { testCaseStore } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Top } from "../../../../brightline/shell";
import { Empty } from "../../../../brightline/ui";
import { currentExpert, database } from "../../../../server/expert";
import { day } from "../../format";

export const metadata = { title: "Test cases" };

export default async function TestCasesPage() {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  const held = await testCaseStore(await database()).list();
  return (
    <>
      <Top
        title="Test cases"
        lead="Invented cases only. The download holds these and your corrections, for the test runner."
        side={
          <div className="acts">
            <Link href="/expert/test-cases/new" className="btn btn-main btn-small">
              Write a test case
            </Link>
            <a href="/expert/export" download className="btn btn-line btn-small">
              Export
            </a>
          </div>
        }
      />
      {held.length === 0 ? (
        <Empty title="No test cases yet." icon="flask">
          <p>Write the first one with the button above.</p>
        </Empty>
      ) : (
        <ul className="latest">
          {held.map((row) => (
            <li key={row.id}>
              <Link href={`/expert/test-cases/${row.id}`}>
                <b>{row.data.title}</b>
                <small>
                  {row.data.reference
                    ? `Reference answer by ${row.data.reference.author}`
                    : "No reference answer yet"}
                  , {day.format(row.updatedAt)}
                </small>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
