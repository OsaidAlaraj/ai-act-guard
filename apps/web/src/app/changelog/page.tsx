import Link from "next/link";
import { Page } from "../../brightline/frames";
import { Icon, type IconName } from "../../brightline/icons";
import { loadPage } from "../../server/site-content";

export const dynamic = "force-dynamic";
export const metadata = { title: "What is new" };

const NEWS = [
  [
    "29 December 2026",
    "You choose what experts get",
    "A case reaches our experts only when you send it, and you can turn off the copy of your result.",
    "mail",
  ],
  [
    "22 December 2026",
    "A calmer report",
    "Rules, dates and to-dos each have their own place, with one PDF to forward.",
    "report",
  ],
  [
    "14 December 2026",
    "Read from a link or a file",
    "Paste a link or add a document and get suggested answers, each with its quote.",
    "link",
  ],
] as const satisfies readonly (readonly [string, string, string, IconName])[];

/** What changed in the product, newest first. Plain text, no data behind it. */
export default async function ChangelogPage() {
  const home = await loadPage("home");
  return (
    <Page frame={home} at="/changelog">
      <article className="news">
        <h1>What is new</h1>
        <ol>
          {NEWS.map(([date, title, text, icon]) => (
            <li key={date}>
              <span className="news-i">
                <Icon name={icon} />
              </span>
              <div>
                <time>{date}</time>
                <h2>{title}</h2>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="news-end">
          <Link className="btn btn-main" href="/check">
            Check a tool with today’s version
          </Link>
        </p>
      </article>
    </Page>
  );
}
