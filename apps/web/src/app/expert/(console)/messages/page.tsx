import { messageStore } from "@aag/db";
import { redirect } from "next/navigation";
import { currentAdmin, currentExpert, database } from "../../../../server/expert";
import { deleteMessage, setMessageStatus } from "../../admin-actions";
import { ConfirmButton } from "../../ConfirmButton";

export const metadata = { title: "Messages" };

const time = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string }>;
}) {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  if (!(await currentAdmin())) redirect("/expert");
  const { show } = await searchParams;
  const all = await messageStore(await database()).list();
  const filter = show === "archived" ? "archived" : show === "all" ? "all" : "open";
  const rows = all.filter((m) =>
    filter === "all"
      ? true
      : filter === "archived"
        ? m.status === "archived"
        : m.status !== "archived",
  );
  const unread = all.filter((m) => m.status === "new").length;

  return (
    <div className="expert">
      <h1>Messages</h1>
      <p className="muted">
        What visitors wrote in the contact form on the front page. {unread} unread.
      </p>
      <div className="filters">
        <nav aria-label="Show">
          {(
            [
              ["open", "Inbox", "/expert/messages"],
              ["archived", "Archived", "/expert/messages?show=archived"],
              ["all", "All", "/expert/messages?show=all"],
            ] as const
          ).map(([id, label, href]) => (
            <a key={id} href={href} aria-current={filter === id ? "page" : undefined}>
              {label}
            </a>
          ))}
        </nav>
      </div>
      {rows.length === 0 && <p className="empty">Nothing here.</p>}
      {rows.map((m) => (
        <article key={m.id} className="card message" data-status={m.status}>
          <header>
            <h2>
              {m.name} <span className="muted">· {m.kind}</span>
            </h2>
            <p className="muted small">
              {m.status === "new" && (
                <>
                  <strong className="status wait">New</strong>
                  {" · "}
                </>
              )}
              {time.format(m.createdAt)} UTC ·{" "}
              <a href={`mailto:${encodeURIComponent(m.email).replace("%40", "@")}`}>{m.email}</a>
            </p>
          </header>
          <p className="message-body">{m.body}</p>
          <div className="people-actions">
            {m.status === "new" && (
              <form action={setMessageStatus}>
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="status" value="read" />
                <button type="submit" className="secondary">
                  Mark as read
                </button>
              </form>
            )}
            {m.status !== "archived" ? (
              <form action={setMessageStatus}>
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="status" value="archived" />
                <button type="submit" className="secondary">
                  Archive
                </button>
              </form>
            ) : (
              <form action={setMessageStatus}>
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="status" value="new" />
                <button type="submit" className="secondary">
                  Move back to inbox
                </button>
              </form>
            )}
            <form action={deleteMessage}>
              <input type="hidden" name="id" value={m.id} />
              <ConfirmButton
                className="quiet"
                ask={`Delete the message from ${m.name}? This cannot be undone.`}
              >
                Delete for good
              </ConfirmButton>
            </form>
          </div>
        </article>
      ))}
    </div>
  );
}
