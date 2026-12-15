import { testCaseStore } from "@aag/db";
import { notFound, redirect } from "next/navigation";
import { currentExpert, database } from "../../../../server/expert";
import { Head } from "../../Head";
import { fieldsFromCase } from "../../test-case-form";
import { TestCaseForm } from "../TestCaseForm";

export const metadata = { title: "Test case · AI Act Guard" };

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
    <main className="page expert">
      <Head />
      <h1>{found ? found.data.title : "New test case"}</h1>
      {saved && <p role="status">Saved.</p>}
      <TestCaseForm
        key={id}
        id={found?.id ?? ""}
        fields={found ? fieldsFromCase(found.data) : {}}
      />
    </main>
  );
}
