import { helpStore } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Empty } from "../../../../brightline/ui";
import { many } from "../../../../brightline/words";
import { STATUS_LABEL } from "../../../../lib/help";
import { currentExpert, database } from "../../../../server/expert";
import { Top, Views } from "../../desk-parts";
import { day } from "../../Queue";

export const metadata = { title: "Help requests" };

const SHOW = { open: "Open", delivered: "Delivered", all: "All" } as const;
type Show = keyof typeof SHOW;
const ORDER = ["new", "accepted", "in-progress", "delivered"];

export default async function HelpListPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string }>;
}) {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  const given = (await searchParams).show;
  const show: Show = given && Object.hasOwn(SHOW, given) ? (given as Show) : "open";
  const store = helpStore(await database());
  await store.purgeExpiredFiles();
  const all = await store.listForExperts();
  const list = all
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
        lead="Requests customers sent from a to-do. Replies are general information, not legal advice."
      />
      <div className="filters">
        <Views
          label="Show"
          items={(Object.keys(SHOW) as Show[]).map((k) => ({
            href: k === "open" ? "/expert/help" : `/expert/help?show=${k}`,
            text: SHOW[k],
            on: k === show,
          }))}
        />
      </div>
      {list.length === 0 ? (
        <Empty title={show === "open" ? "No open requests." : "Nothing here."}>
          <p>Requests appear here when a customer chooses “Get help” on a to-do.</p>
        </Empty>
      ) : (
        <ol className="asks">
          {list.map((c) => (
            <li key={c.id}>
              <Link href={`/expert/help/${c.id}`} data-live={c.status !== "delivered" || undefined}>
                <span className="asks-s">
                  {STATUS_LABEL[c.status as keyof typeof STATUS_LABEL]}
                </span>
                <span>
                  <b>
                    {c.company} · {c.tool}: {c.documentType}
                  </b>
                  <small>
                    {day.format(c.createdAt)}
                    {c.lastAuthor === "customer" ? ", customer replied" : ""}
                  </small>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
      <p className="hint">{many(all.length, "request")} in all.</p>
    </>
  );
}
