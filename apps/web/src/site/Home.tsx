import Link from "next/link";
import type { ReactNode } from "react";
import type { StepVerdict } from "@aag/engine";
import { buttonClass } from "../components/keel/Button";
import { Icon } from "../components/keel/icons";
import { Tally } from "../components/keel/Tally";
import { VerdictMark } from "../components/keel/VerdictDisc";
import { VERDICT_WORD } from "../components/keel/verdict";
import { ContactForm } from "./ContactForm";
import { ScrollStory } from "./ScrollStory";
import { SectionLink } from "./SectionLink";
import type { HomeSamples } from "../server/home-samples";
import type { HomeDoc } from "./defaults";
import "./home.css";
import { Glow } from "../components/glow/Glow";

const Pic = ({ src, className }: { src: string; className: string }) =>
  // eslint-disable-next-line @next/next/no-img-element -- an uploaded picture, served as it is
  src ? <img src={src} alt="" className={className} /> : null;

/** A link to another page, or to a section of this one. */
const To = ({
  href,
  className,
  children,
}: {
  href: string;
  className?: string | undefined;
  children: ReactNode;
}) => {
  if (href.startsWith("#"))
    return (
      <SectionLink href={href} className={className}>
        {children}
      </SectionLink>
    );
  return href.startsWith("/") ? (
    <Link href={href} className={className} replace={href.startsWith("/#")}>
      {children}
    </Link>
  ) : (
    <a href={href} className={className}>
      {children}
    </a>
  );
};

const verdictOf = (word: string): StepVerdict =>
  word === VERDICT_WORD.applies
    ? "applies"
    : word === VERDICT_WORD["cannot-tell"]
      ? "cannot-tell"
      : "does-not-apply";

/** The headline, with the words "the AI tool" in the accent when the title contains them. */
function Headline({ title }: { title: string }) {
  const at = title.indexOf("the AI tool");
  if (at < 0) return <>{title}</>;
  return (
    <>
      {title.slice(0, at)}
      <em>the AI tool</em>
      {title.slice(at + "the AI tool".length)}
    </>
  );
}

/** The front page: one page, every word and picture from the admin's content. */
export function Home({ doc, samples }: { doc: HomeDoc; samples: HomeSamples }) {
  const {
    brand,
    nav,
    hero,
    facts,
    how,
    customers,
    sample,
    partners,
    pricing,
    faq,
    contact,
    footer,
  } = doc;
  const Brand = () => (
    <p className="kh-brand">
      <Link href="/" replace className="kh-brand-link" aria-label={`${brand.name}, front page`}>
        {brand.logo ? <Pic src={brand.logo} className="kh-logo" /> : <span className="keel-mark" />}
        {brand.name}
      </Link>
    </p>
  );
  const rows = hero.sampleRows.map((row) => ({ ...row, v: verdictOf(row.verdict) }));
  return (
    <div className="kh">
      <header className="kh-nav">
        <div className="kh-in">
          <Brand />
          <nav aria-label="Sections" className="kh-links">
            {nav.links.map((l) => (
              <To key={l.label} href={l.href}>
                {l.label}
              </To>
            ))}
          </nav>
          <To href={nav.signIn.href} className="kh-signin">
            {nav.signIn.label}
          </To>
          <To href={nav.cta.href} className={`${buttonClass("primary")} kh-cta`}>
            {nav.cta.label}
          </To>
          <details className="kh-menu">
            <summary>Menu</summary>
            <nav aria-label="Sections (menu)">
              {/* The header has no room for it on a phone. */}
              <To href={nav.signIn.href}>{nav.signIn.label}</To>
              {nav.links.map((l) => (
                <To key={l.label} href={l.href}>
                  {l.label}
                </To>
              ))}
            </nav>
          </details>
        </div>
      </header>

      <main>
        {hero.show && (
          <section className="kh-hero" aria-labelledby="hero-title">
            <Glow live />
            <div className="kh-hero-text">
              <h1 id="hero-title">
                <Headline title={hero.title} />
              </h1>
              <p className="kh-lede">{hero.text}</p>
              <To href={hero.primary.href} className="kh-ask">
                <span className="kh-ask-text">
                  <Icon name="doc" />
                  Paste a link to the tool you use
                </span>
                <span className="keel-btn keel-btn--primary">{hero.primary.label}</span>
              </To>
              <p className="kh-fine">
                {hero.describeLead} <To href={hero.describe.href}>{hero.describe.label}</To>.{" "}
                {hero.note}
              </p>
            </div>
            <div className="kh-hero-win" role="group" aria-label={hero.sampleLabel}>
              <div className="keel-window kh-window kh-window--hero">
                <div className="kh-rail" aria-hidden="true">
                  <span className="keel-mark" />
                  {(["home", "doc"] as const).map((name) => (
                    <span
                      key={name}
                      className="kh-rail-i"
                      data-on={name === "doc" ? "true" : undefined}
                    >
                      <Icon name={name} />
                    </span>
                  ))}
                </div>
                <div className="keel-main kh-main">
                  <div className="keel-bar">
                    <span className="kh-chip">{hero.sampleLabel}</span>
                    <span>Keel ›</span>
                    <b>{hero.sampleTitle}</b>
                    <span>› Result</span>
                  </div>
                  <div className="kh-sample">
                    <div className="kh-scene-head">
                      <div>
                        <p className="kh-h3">{hero.sampleTitle}</p>
                        <p className="kh-muted">Indicative assessment, not legal advice.</p>
                      </div>
                      <Tally verdicts={samples.heroVerdicts} />
                    </div>
                    <ul className="kh-rules">
                      {rows.map((row, i) => (
                        <li
                          key={row.label}
                          className="kh-rule"
                          data-selected={i === 0 ? "true" : undefined}
                        >
                          <VerdictMark verdict={row.v} />
                          <div>
                            <b>{row.label}</b>
                            <small>{row.why}</small>
                          </div>
                          <span className="kh-vword" data-verdict={row.v}>
                            {VERDICT_WORD[row.v]}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {facts.show && (
          <section className="kh-in kh-facts" aria-label="At a glance">
            <ul>
              {facts.items.map((f) => (
                <li key={f.title}>
                  <strong>{f.title}</strong>
                  <span>{f.text}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {how.show && (
          <section id="how" className="kh-in kh-sec kh-sec--story" aria-labelledby="how-h">
            <header className="kh-head">
              <h2 id="how-h" className="kh-h2">
                {how.title}
              </h2>
              {how.text && <p className="kh-sub">{how.text}</p>}
            </header>
            <ol className="kh-steps">
              {how.steps.map((s) => (
                <li key={s.title}>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
            <ScrollStory sample={samples.story} />
          </section>
        )}

        {customers.show && (
          <section id="customers" className="kh-in kh-sec" aria-labelledby="customers-h">
            <header className="kh-head">
              <h2 id="customers-h" className="kh-h2">
                {customers.title}
              </h2>
              {customers.text && <p className="kh-sub">{customers.text}</p>}
            </header>
            <div className="kh-two">
              {customers.groups.map((g) => (
                <article key={g.label} className="kh-card-big">
                  <Pic src={g.image} className="kh-card-img" />
                  <h3>{g.label}</h3>
                  <p className="kh-strong">{g.title}</p>
                  <p className="kh-muted">{g.text}</p>
                  <ul className="kh-tags">
                    {g.tags.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <p className="kh-note">
              <To href={customers.noteLink.href}>{customers.noteLink.label}</To>
            </p>
            {customers.note && <p className="kh-muted">{customers.note}</p>}
          </section>
        )}

        {sample.show && (
          <section id="sample" className="kh-in kh-sec" aria-labelledby="sample-h">
            <div className="kh-split">
              <div>
                <header className="kh-head">
                  <h2 id="sample-h" className="kh-h2">
                    {sample.title}
                  </h2>
                  {sample.text && <p className="kh-sub">{sample.text}</p>}
                </header>
                <p className="kh-gap">
                  <a href={sample.button.href} className={buttonClass("primary")} download>
                    <Icon name="download" />
                    {sample.button.label}
                  </a>
                </p>
              </div>
              {sample.image ? <Pic src={sample.image} className="kh-sample-img" /> : <Pages />}
            </div>
          </section>
        )}

        {partners.show && (
          <section id="partners" className="kh-in kh-sec" aria-labelledby="partners-h">
            <header className="kh-head">
              <h2 id="partners-h" className="kh-h2">
                {partners.title}
              </h2>
              {partners.text && <p className="kh-sub">{partners.text}</p>}
            </header>
            <ul className="kh-three">
              {partners.cards.map((c) => (
                <li key={c.title} className="kh-card-big">
                  <Pic src={c.image} className="kh-card-img" />
                  <h3>{c.title}</h3>
                  <p className="kh-muted">{c.text}</p>
                </li>
              ))}
            </ul>
            <p className="kh-gap">
              <To href={partners.talk.href} className={buttonClass("primary")}>
                {partners.talk.label}
              </To>
            </p>
            <div className="kh-expert">
              <div>
                <h3>{partners.expert.title}</h3>
                <p className="kh-muted">{partners.expert.text}</p>
              </div>
              <To href={partners.expert.button.href} className={buttonClass("secondary")}>
                {partners.expert.button.label}
              </To>
            </div>
          </section>
        )}

        {pricing.show && (
          <section id="pricing" className="kh-in kh-sec" aria-labelledby="pricing-h">
            <header className="kh-head">
              <h2 id="pricing-h" className="kh-h2">
                {pricing.title}
              </h2>
              {pricing.text && <p className="kh-sub">{pricing.text}</p>}
            </header>
            <ul className="kh-three">
              {pricing.plans.map((p) => (
                <li key={p.name} className="kh-card-big">
                  <h3>{p.name}</h3>
                  <p className="kh-strong">{p.price}</p>
                  <p className="kh-muted">{p.text}</p>
                  <p className="kh-gap">
                    <To href={p.button.href} className={buttonClass("secondary")}>
                      {p.button.label}
                    </To>
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {faq.show && (
          <section id="faq" className="kh-in kh-sec" aria-labelledby="faq-h">
            <header className="kh-head">
              <h2 id="faq-h" className="kh-h2">
                {faq.title}
              </h2>
            </header>
            <ul className="kh-qa">
              {faq.items.map((item) => (
                <li key={item.question} className="kh-card-big">
                  <h3>{item.question}</h3>
                  <p className="kh-muted">{item.answer}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {contact.show && (
          <section id="contact" className="kh-in kh-sec" aria-labelledby="contact-h">
            <div className="kh-contact">
              <div>
                <header className="kh-head">
                  <h2 id="contact-h" className="kh-h2">
                    {contact.title}
                  </h2>
                  {contact.text && <p className="kh-sub">{contact.text}</p>}
                </header>
                <p className="kh-mail">{contact.email}</p>
                <p className="kh-muted">{contact.place}</p>
              </div>
              <ContactForm words={contact} />
            </div>
          </section>
        )}
      </main>

      <footer className="kh-foot">
        <div className="kh-in">
          <div className="kh-foot-grid">
            <div>
              <Brand />
              <p>{footer.text}</p>
            </div>
            {footer.columns.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h2>{col.title}</h2>
                {col.links.map((l) => (
                  <To key={l.label} href={l.href}>
                    {l.label}
                  </To>
                ))}
              </nav>
            ))}
          </div>
          <p className="kh-foot-line">
            <span>{footer.line}</span>
            <span>{footer.side}</span>
          </p>
        </div>
      </footer>
    </div>
  );
}

/** Two real pages of the sample PDF, rendered from /sample-report.pdf. */
function Pages() {
  return (
    <div className="kh-pages" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="kh-paper back" src="/sample/cover.png" alt="" width={794} height={1123} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="kh-paper front" src="/sample/verdicts.png" alt="" width={794} height={1123} />
    </div>
  );
}
