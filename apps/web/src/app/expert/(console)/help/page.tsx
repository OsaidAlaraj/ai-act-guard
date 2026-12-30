import { helpStore } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Choose } from "../../../../brightline/choose";
import { Top } from "../../../../brightline/shell";
import { Empty } from "../../../../brightline/ui";
import { STATUS_LABEL } from "../../../../lib/help";
import { currentExpert, database } from "../../../../server/expert";
import { day } from "../../format";

export const metadata = { title: "Help requests" };

const SHOW = { open: "Open", delivered: "Delivered", all: "All" } as const;
const ORDER = ["new", "accepted", "in-progress", "delivered"];

export default async function HelpListPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string }>;
}) {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  const given = (await searchParams).show;
  const show = given && Object.hasOwn(SHOW, given) ? given : "open";
  const store = helpStore(await database());
  await store.purgeExpiredFiles();
  const all = await store.listForExperts();
  const cases = all
    .filter((c) => show === "all" || (c.status === "delivered") === (show === "delivered"))
    .sort(
      (a, b) =>
        ORDER.indexOf(a.status) - ORDER.indexOf(b.status) ||
        a.createdAt.getTime() - b.createdAt.getTime(),
    );
  return (
    <>
      <Top
        title="Help requests"
        lead="Customers ask for help on one to-do. Reply after you accept. Replies are general information, not legal advice."
      />
      <div className="filters">
        <Choose label="Show" icon="filter" name="show" options={SHOW} value={show} empty="open" />
      </div>
      {cases.length === 0 ? (
        <Empty title={show === "open" ? "No open requests." : "Nothing here."}>
          <p>Requests appear here when a customer chooses “Get help” on a to-do.</p>
        </Empty>
      ) : (
        <ol className="asks">
          {cases.map((c) => (
            <li key={c.id}>
              <Link href={`/expert/help/${c.id}`} data-live={c.status !== "delivered" || undefined}>
                <span className="asks-s">
                  {STATUS_LABEL[c.status as keyof typeof STATUS_LABEL]}
                </span>
                <span>
                  <b>{c.documentType}</b>
                  <small>
                    {c.tool} at {c.company}, {day.format(c.createdAt)}
                    {c.lastAuthor === "customer" ? ". Customer replied" : ""}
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
