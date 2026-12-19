import { messageStore } from "@aag/db";
import { redirect } from "next/navigation";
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

const ICONS = {
  read: "M4 12.5l5 5L20 6.5",
  archive: "M4 7h16M6 7v12h12V7M10 11h4",
  back: "M9 7l-5 5 5 5M4 12h16",
  delete: "M5 7h14M10 7V5h4v2M7 7l1 13h8l1-13",
};

/** A button's picture, with its words for a screen reader and for the pointer resting on it. */
function Icon({ name, label }: { name: keyof typeof ICONS; label: string }) {
  return (
    <span className="icon-face" title={label}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d={ICONS[name]} />
      </svg>
      <span className="sr-only">{label}</span>
    </span>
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
      {rows.length === 0 && (
        <p className="empty">No messages here. The contact form on the front page sends them.</p>
      )}
      {rows.length > 0 && (
        // Keyed by the view, so ticks do not carry over to another list.
        <form id="bulk" key={filter} className="bulk">
          <SelectAll form="bulk" />
          <button type="submit" className="quiet" formAction={readMessages}>
            <Icon name="read" label="Mark selected as read" />
          </button>
          <button type="submit" className="quiet" formAction={archiveMessages}>
            <Icon name="archive" label="Archive selected" />
          </button>
          <ConfirmButton
            className="quiet"
            ask="Delete the selected messages? This cannot be undone."
            action={deleteMessages}
          >
            <Icon name="delete" label="Delete selected" />
          </ConfirmButton>
        </form>
      )}
      {rows.map((m) => (
        <article key={m.id} className="card message" data-status={m.status}>
          <header className="message-head">
            <input
              type="checkbox"
              name="id"
              value={m.id}
              form="bulk"
              aria-label={`Select the message from ${m.name}`}
            />
            <h2>{m.name}</h2>
            {m.status === "new" && <strong className="status wait">New</strong>}
            <span className="muted small">{time.format(m.createdAt)} UTC</span>
          </header>
          <p className="muted small">
            <a href={mail(m.email)}>{m.email}</a> · {m.kind}
          </p>
          <p className="message-body">{m.body}</p>
          <div className="people-actions">
            {m.status === "new" && (
              <form action={setMessageStatus}>
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="status" value="read" />
                <button type="submit" className="quiet">
                  <Icon name="read" label="Mark as read" />
                </button>
              </form>
            )}
            {m.status !== "archived" ? (
              <form action={setMessageStatus}>
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="status" value="archived" />
                <button type="submit" className="quiet">
                  <Icon name="archive" label="Archive" />
                </button>
              </form>
            ) : (
              <form action={setMessageStatus}>
                <input type="hidden" name="id" value={m.id} />
                <input type="hidden" name="status" value="new" />
                <button type="submit" className="quiet">
                  <Icon name="back" label="Move back to inbox" />
                </button>
              </form>
            )}
            <form action={deleteMessage}>
              <input type="hidden" name="id" value={m.id} />
              <ConfirmButton
                className="quiet"
                ask={`Delete the message from ${m.name}? This cannot be undone.`}
              >
                <Icon name="delete" label="Delete for good" />
              </ConfirmButton>
            </form>
          </div>
        </article>
      ))}
    </div>
  );
}
