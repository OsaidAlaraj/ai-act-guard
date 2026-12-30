import Link from "next/link";
import { Page, type Frame } from "../brightline/frames";
import type { PrivacyDoc, TERMS_DEFAULTS } from "./defaults";
import { Contents } from "./Contents";
import { Prose } from "./Prose";

/** A part's address on the page: its heading in lower case, letters joined by dashes. */
const slug = (heading: string) =>
  heading
    .toLowerCase()
    .replace(/[^a-z]+/g, "-")
    .replace(/^-|-$/g, "");

/** The words of a policy page, one column wide, with the list of its parts (F-28). */
export function ReadingPage({
  doc,
  company,
  frame,
  other,
}: {
  doc: PrivacyDoc | typeof TERMS_DEFAULTS;
  company: PrivacyDoc["company"];
  frame: Frame;
  other: { href: string; label: string };
}) {
  const parts = doc.sections.map((s, i) => ({ id: slug(s.heading) || `part-${i + 1}`, ...s }));
  const when = [doc.updated, doc.status].filter(Boolean).join(" · ");
  return (
    <Page frame={frame}>
      <article className="prose">
        <header>
          <h1>{doc.title}</h1>
          <p className="lead">{doc.intro}</p>
          <p className="when">{when}</p>
        </header>
        <Contents parts={parts} />
        <div className="prose-body">
          {company.name && (
            <section>
              <h2>The company</h2>
              <p>
                Run by: {[company.name, company.address].filter(Boolean).join(", ")}
                {company.contact && <>. Contact: {company.contact}</>}
              </p>
            </section>
          )}
          {parts.map((s) => (
            <section key={s.id} id={s.id}>
              <h2>{s.heading}</h2>
              <Prose text={s.text} />
            </section>
          ))}
          <p className="prose-next">
            <Link className="btn btn-line" href={other.href}>
              {other.label}
            </Link>
          </p>
        </div>
      </article>
    </Page>
  );
}
