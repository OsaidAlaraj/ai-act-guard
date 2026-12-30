import Link from "next/link";
import { Page, type Frame } from "../brightline/frames";
import type { PrivacyDoc, TERMS_DEFAULTS } from "./defaults";
import { ProseNav } from "./reading-parts";

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z]+/g, "-")
    .replace(/^-|-$/g, "");

/** Plain text: lines are paragraphs, "- " lines are a list. Never HTML. */
function Text({ text }: { text: string }) {
  const lines = text.split("\n"),
    bullets = lines.filter((l) => l.startsWith("- "));
  return (
    <>
      {lines
        .filter((l) => !l.startsWith("- ") && l.trim())
        .map((l, i) => (
          <p key={i}>{l}</p>
        ))}
      {bullets.length > 0 && (
        <ul>
          {bullets.map((b, i) => (
            <li key={i}>{b.slice(2)}</li>
          ))}
        </ul>
      )}
    </>
  );
}

/** The words of a policy page, one column wide. */
export function ReadingPage({
  doc,
  company,
  frame,
  page,
}: {
  doc: PrivacyDoc | typeof TERMS_DEFAULTS;
  company: PrivacyDoc["company"];
  frame: Frame;
  page: "privacy" | "terms";
}) {
  const ids = doc.sections.map((s) => slug(s.heading));
  return (
    <Page frame={frame}>
      <article className={`prose prose-${page}`}>
        <header>
          <h1>{doc.title}</h1>
          <p className="lead">{doc.intro}</p>
          <p className="when">
            {doc.updated}
            {doc.status && ` · ${doc.status}`}
          </p>
        </header>
        <ProseNav sections={doc.sections.map((s, i) => ({ heading: s.heading, id: ids[i]! }))} />
        <div className="prose-body">
          {company.name && (
            <section>
              <h2>The company</h2>
              <p>
                {company.name}
                {company.address && `, ${company.address}`}
                {company.contact && `. ${company.contact}`}
              </p>
            </section>
          )}
          {doc.sections.map((s, i) => (
            <section key={s.heading} id={ids[i]!}>
              <h2>{s.heading}</h2>
              <Text text={s.text} />
            </section>
          ))}
          <p className="prose-next">
            {page === "privacy" ? (
              <Link className="btn btn-line" href="/terms">
                Read the terms of use
              </Link>
            ) : (
              <Link className="btn btn-line" href="/privacy">
                Read the privacy page
              </Link>
            )}
          </p>
        </div>
      </article>
    </Page>
  );
}
