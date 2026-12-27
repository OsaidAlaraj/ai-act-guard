import type { PrivacyDoc, TERMS_DEFAULTS } from "./defaults";
import { Prose } from "./Prose";

/** The words of a policy page, one column wide. */
export function ReadingPage({ doc }: { doc: PrivacyDoc | typeof TERMS_DEFAULTS }) {
  return (
    <main className="kh-doc">
      <h1>{doc.title}</h1>
      <p className="kh-muted kh-small">{doc.updated}</p>
      {doc.status && <p className="kh-draft">{doc.status}</p>}
      <p className="kh-doc-intro">{doc.intro}</p>
      {doc.sections.map((s) => (
        <section key={s.heading}>
          <h2>{s.heading}</h2>
          <Prose text={s.text} />
        </section>
      ))}
    </main>
  );
}
