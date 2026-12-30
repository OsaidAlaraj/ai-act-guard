import { messageStore } from "@aag/db";
import { redirect } from "next/navigation";
import { Empty } from "../../../../brightline/ui";
import { currentAdmin, currentExpert, database } from "../../../../server/expert";
import {
  archiveMessages,
  deleteMessage,
  deleteMessages,
  readMessages,
  setMessageStatus,
} from "../../admin-actions";
import { ConfirmButton } from "../../ConfirmButton";
import { Top, Views } from "../../desk-parts";
import { SelectAll } from "../../SelectAll";

export const metadata = { title: "Messages" };

const time = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

const mail = (email: string) => `mailto:${encodeURIComponent(email).replace("%40", "@")}`;

const SMALL = "btn btn-line btn-small";

/** A one-button form that changes a message's status. */
function Move({ id, status, children }: { id: string; status: string; children: string }) {
  return (
    <form action={setMessageStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <button type="submit" className={SMALL}>
        {children}
      </button>
    </form>
  );
}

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
    <>
      <Top
        title="Messages"
        lead={`What visitors wrote in the contact form on the front page. ${unread} unread.`}
      />
      <div className="filters">
        <Views
          label="Show"
          items={(
            [
              ["open", "Inbox", "/expert/messages"],
              ["archived", "Archived", "/expert/messages?show=archived"],
              ["all", "All", "/expert/messages?show=all"],
            ] as const
          ).map(([id, text, href]) => ({ href, text, on: filter === id }))}
        />
      </div>
      {rows.length === 0 && (
        <Empty title="No messages here.">
          <p>The contact form on the front page sends them.</p>
        </Empty>
      )}
      {rows.length > 0 && (
        // Keyed by the view, so ticks do not carry over to another list.
        <form id="bulk" key={filter} className="bulk">
          <SelectAll form="bulk" />
          <button type="submit" className={SMALL} formAction={readMessages}>
            Mark selected as read
          </button>
          <button type="submit" className={SMALL} formAction={archiveMessages}>
            Archive selected
          </button>
          <ConfirmButton
            title="Delete the selected messages?"
            question="Delete the selected messages for good? This cannot be undone."
            yes="Delete"
            action={deleteMessages}
          >
            Delete selected
          </ConfirmButton>
        </form>
      )}
      <ul>
        {rows.map((m) => (
          <li key={m.id} className="msg" data-status={m.status}>
            <label className="tick">
              <input
                type="checkbox"
                name="id"
                value={m.id}
                form="bulk"
                aria-label={`Select the message from ${m.name}`}
              />
              <i aria-hidden="true" />
            </label>
            <div>
              <h2>
                {m.status === "new" && <span>New: </span>}
                {m.name}
              </h2>
              <p className="hint">
                <a href={mail(m.email)}>{m.email}</a>, {m.kind}, {time.format(m.createdAt)} UTC
              </p>
              <p className="msg-t">{m.body}</p>
            </div>
            <div className="acts">
              {m.status === "new" && (
                <Move id={m.id} status="read">
                  Mark as read
                </Move>
              )}
              {m.status !== "archived" ? (
                <Move id={m.id} status="archived">
                  Archive
                </Move>
              ) : (
                <Move id={m.id} status="new">
                  Move back to inbox
                </Move>
              )}
              <form action={deleteMessage}>
                <input type="hidden" name="id" value={m.id} />
                <ConfirmButton
                  title="Delete this message?"
                  question={`Delete the message from ${m.name} for good? This cannot be undone.`}
                  yes="Delete"
                  className="btn btn-quiet btn-small"
                >
                  Delete
                </ConfirmButton>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
