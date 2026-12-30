import { testCaseStore } from "@aag/db";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Top } from "../../../../../brightline/shell";
import { currentExpert, database } from "../../../../../server/expert";
import { fieldsFromCase } from "../../../test-case-form";
import { TestCaseForm } from "../TestCaseForm";

export const metadata = { title: "Test case" };

export default async function TestCasePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  const { id } = await params;
  const isNew = id === "new";
  const found = isNew ? undefined : await testCaseStore(await database()).get(id);
  if (!isNew && !found) notFound();
  const { saved } = await searchParams;
  return (
    <>
      <Top
        title={found ? found.data.title : "New test case"}
        lead="Invented companies only."
        side={<Link href="/expert/test-cases">All test cases</Link>}
      />
      <p role="status" className="hint">
        {saved ? "Saved." : ""}
      </p>
      <TestCaseForm
        key={id}
        id={found?.id ?? ""}
        fields={found ? fieldsFromCase(found.data) : {}}
      />
    </>
  );
}
