import { caseStore, testCaseStore } from "@aag/db";
import { currentExpert, database } from "../../../server/expert";
import { caseFromCorrection } from "../test-case-form";

/** Test cases and corrected assessments, in the format the test runner reads. */
export async function GET() {
  if (!(await currentExpert())) return new Response("Not found", { status: 404 });
  const db = await database();
  const queue = caseStore(db);
  const corrections = await Promise.all(
    (await queue.list()).map(async ({ id, input }) =>
      caseFromCorrection({ id, input, answers: await queue.answers(id) }),
    ),
  );
  const written = (await testCaseStore(db).list()).map((row) => row.data);
  return new Response(
    JSON.stringify([...written, ...corrections.filter((entry) => entry !== undefined)], null, 2),
    {
      headers: {
        "content-type": "application/json",
        "content-disposition": 'attachment; filename="expert-cases.json"',
        "cache-control": "no-store",
      },
    },
  );
}
