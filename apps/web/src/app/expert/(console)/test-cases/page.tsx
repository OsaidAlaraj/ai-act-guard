import { testCaseStore } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Empty } from "../../../../brightline/ui";
import { currentExpert, database } from "../../../../server/expert";
import { Top } from "../../desk-parts";
import { day } from "../../Queue";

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
            <Link href="/expert/test-cases/new" className="btn btn-main">
              Write a test case
            </Link>
            <a href="/expert/export" download className="btn btn-line">
              Download for the test runner
            </a>
          </div>
        }
      />
      {held.length === 0 ? (
        <Empty title="No test cases yet.">
          <p>
            Write the first one: an invented tool, scripted answers, and what an expert would
            expect.
          </p>
        </Empty>
      ) : (
        <ol className="asks">
          {held.map((row) => (
            <li key={row.id}>
              <Link href={`/expert/test-cases/${row.id}`}>
                <span className="asks-s">
                  {row.data.reference ? "Has reference" : "No reference"}
                </span>
                <span>
                  <b>{row.data.title}</b>
                  <small>
                    {row.data.reference
                      ? `Reference answer by ${row.data.reference.author}`
                      : "No reference answer yet"}
                    , {day.format(row.updatedAt)}
                  </small>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
