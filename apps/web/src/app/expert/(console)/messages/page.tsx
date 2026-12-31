import { messageStore } from "@aag/db";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Choose } from "../../../../brightline/choose";
import { Top } from "../../../../brightline/shell";
import { Btn, Empty } from "../../../../brightline/ui";
import { many } from "../../../../brightline/words";
import { INVITE_KIND } from "../../../../server/invite-request";
import { currentAdmin, currentExpert, database } from "../../../../server/expert";
import {
  archiveMessages,
  deleteMessage,
  deleteMessages,
  readMessages,
  setMessageStatus,
} from "../../admin-actions";
import { SelectAll } from "../../SelectAll";
import { ConfirmButton } from "../../ConfirmButton";

export const metadata = { title: "Messages" };

const time = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

const mail = (email: string) => `mailto:${encodeURIComponent(email).replace("%40", "@")}`;

export default async function MessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string }>;
}) {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  if (!(await currentAdmin())) redirect("/expert");
  const { show } = await searchParams;
  const all = await messageStore(await database()).list();
  // Requests for an invite have their own view; the other views are only the contact form.
  const asks = all.filter((m) => m.kind === INVITE_KIND);
  const contact = all.filter((m) => m.kind !== INVITE_KIND);
  const filter =
    show === "invites"
      ? "invites"
      : show === "archived"
        ? "archived"
        : show === "all"
          ? "all"
          : "open";
  const rows = (filter === "invites" ? asks : contact).filter((m) =>
    filter === "all"
      ? true
      : filter === "archived"
        ? m.status === "archived"
        : m.status !== "archived",
  );
  const unread = contact.filter((m) => m.status === "new").length;
  const waiting = asks.filter((m) => m.status !== "archived").length;

  const mark = (id: string, status: string, text: string, who: string) => (
    <form action={setMessageStatus}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <Btn small type="submit">
        {text}
        <span className="sr"> {who}</span>
      </Btn>
    </form>
  );

  return (
    <>
      <Top
        title="Messages"
        lead={`What visitors wrote in the contact form on the front page. ${unread} unread.`}
      />
      <div className="filters">
        <Choose
          label="Show"
          icon="filter"
          name="show"
          options={{
            open: "Inbox",
            invites: `Invite requests${waiting ? ` (${waiting})` : ""}`,
            archived: "Archived",
            all: "All",
          }}
          value={filter}
          empty="open"
        />
      </div>
      {rows.length === 0 ? (
        <Empty title={filter === "invites" ? "No invite requests." : "No messages here."}>
          <p>
            {filter === "invites"
              ? "People who ask for an invite on the expert sign-in page appear here."
              : "The contact form on the front page sends them."}
          </p>
        </Empty>
      ) : (
        <>
          {/* Keyed by the view, so ticks do not carry over to another list. */}
          <form id="bulk" key={filter} className="bulk">
            <SelectAll form="bulk" />
            <Btn small type="submit" formAction={readMessages}>
              Mark selected as read
            </Btn>
            <Btn small type="submit" formAction={archiveMessages}>
              Archive selected
            </Btn>
            <ConfirmButton
              className="btn btn-quiet btn-small"
              ask="Delete the selected messages? This cannot be undone."
              action={deleteMessages}
            >
              Delete selected
            </ConfirmButton>
          </form>
          <ul>
            {rows.map((m) => (
              <li className="msg" key={m.id} data-status={m.status}>
                <input
                  type="checkbox"
                  name="id"
                  value={m.id}
                  form="bulk"
                  aria-label={`Select the message from ${m.name}`}
                />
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
                  {m.status === "new" && mark(m.id, "read", "Mark as read", `: ${m.name}`)}
                  {m.kind === INVITE_KIND && m.status !== "archived" && (
                    <Link
                      className="btn btn-main btn-small"
                      href={`/expert/team?invite=${encodeURIComponent(m.email)}#people`}
                    >
                      Send invite<span className="sr"> to {m.email}</span>
                    </Link>
                  )}
                  {m.status !== "archived"
                    ? mark(
                        m.id,
                        "archived",
                        m.kind === INVITE_KIND ? "Dismiss" : "Archive",
                        `the message from ${m.name}`,
                      )
                    : mark(m.id, "new", "Move to inbox", `: ${m.name}`)}
                  <form action={deleteMessage}>
                    <input type="hidden" name="id" value={m.id} />
                    <ConfirmButton
                      className="btn btn-quiet btn-small"
                      ask={`Delete the message from ${m.name}? This cannot be undone.`}
                    >
                      Delete<span className="sr"> the message from {m.name}</span>
                    </ConfirmButton>
                  </form>
                </div>
              </li>
            ))}
          </ul>
          <p className="hint">{many(rows.length, "message")} shown.</p>
        </>
      )}
    </>
  );
}
