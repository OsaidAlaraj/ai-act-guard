import type { PrivacyDoc, TERMS_DEFAULTS } from "./defaults";
import { Prose } from "./Prose";

/** The words of a policy page, one column wide. */
export function ReadingPage({
  doc,
  company,
}: {
  doc: PrivacyDoc | typeof TERMS_DEFAULTS;
  company: PrivacyDoc["company"];
}) {
  return (
    <main id="main" className="kh-doc">
      <h1>{doc.title}</h1>
      <p className="kh-muted kh-small">{doc.updated}</p>
      {doc.status && <p className="kh-draft">{doc.status}</p>}
      <p className="kh-doc-intro">{doc.intro}</p>
      {company.name && (
        <p>
          Run by: {[company.name, company.address].filter(Boolean).join(", ")}
          {company.contact && (
            <>
              <br />
              Contact: {company.contact}
            </>
          )}
        </p>
      )}
      {doc.sections.length > 3 && (
        <nav className="kh-doc-toc" aria-label="On this page">
          <b>On this page</b>
          <ul>
            {doc.sections.map((s, i) => (
              <li key={s.heading}>
                <a href={`#part-${i + 1}`}>{s.heading}</a>
              </li>
            ))}
          </ul>
        </nav>
      )}
      {doc.sections.map((s, i) => (
        <section key={s.heading}>
          <h2 id={`part-${i + 1}`}>{s.heading}</h2>
          <Prose text={s.text} />
        </section>
      ))}
    </main>
  );
}
