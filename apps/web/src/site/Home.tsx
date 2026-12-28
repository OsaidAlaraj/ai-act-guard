import Link from "next/link";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import type { StepVerdict } from "@aag/engine";
import { Icon } from "../components/keel/icons";
import { Tally } from "../components/keel/Tally";
import { VerdictMark } from "../components/keel/VerdictDisc";
import { VERDICT_WORD } from "../components/keel/verdict";
import { ContactForm } from "./ContactForm";
import { HowTabs } from "./HowTabs";
import { Counter, Marquee, LiveGlow, Menu } from "./Motion";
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

/**
 * The headline, word by word, with "the AI tool" marked when the title contains it. Each word
 * carries its place in the line, which the stylesheet turns into a delay.
 */
function Headline({ title }: { title: string }) {
  const mark = "the AI tool";
  const at = title.indexOf(mark);
  const parts = at < 0 ? [title] : [title.slice(0, at), mark, title.slice(at + mark.length)];
  let place = 0;
  const words = (text: string) =>
    text.split(/(\s+)/).map((word, i) =>
      word.trim() ? (
        <span key={i} className="kh-word" style={{ "--i": place++ } as CSSProperties}>
          {word}
        </span>
      ) : (
        word
      ),
    );
  return (
    <>
      {parts.map((part, i) =>
        part === mark ? <em key={i}>{words(part)}</em> : <Fragment key={i}>{words(part)}</Fragment>,
      )}
    </>
  );
}

/** "6 legal checks" is a figure and what it counts. */
const figureOf = (title: string) => /^(\d+)\s+(.+)$/.exec(title);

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
  const figures = facts.items.flatMap((f) => {
    const found = figureOf(f.title);
    return found ? [{ ...f, value: Number(found[1]), label: found[2]! }] : [];
  });
  const sayings = facts.items.filter((f) => !figureOf(f.title));
  const tools = [...new Set(customers.groups.flatMap((g) => g.tags))];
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
          <To href={nav.cta.href} className="kh-btn kh-btn--ink kh-cta">
            {nav.cta.label}
          </To>
          <Menu>
            <nav aria-label="Sections (menu)">
              {/* The header has no room for it on a phone. */}
              <To href={nav.signIn.href}>{nav.signIn.label}</To>
              {nav.links.map((l) => (
                <To key={l.label} href={l.href}>
                  {l.label}
                </To>
              ))}
            </nav>
          </Menu>
        </div>
      </header>

      <main id="main">
        {hero.show && (
          <section className="kh-hero" aria-labelledby="hero-title">
            <LiveGlow />
            <span className="kh-hero-mark" aria-hidden="true">
              {brand.logo ? <Pic src={brand.logo} className="kh-logo" /> : <span />}
            </span>
            <h1 id="hero-title">
              <Headline title={hero.title} />
            </h1>
            <p className="kh-lede">{hero.text}</p>
            <p className="kh-actions">
              <To href={hero.primary.href} className="kh-btn kh-btn--light">
                {hero.primary.label}
              </To>
              <To href={hero.secondary.href} className="kh-btn kh-btn--glass">
                {hero.secondary.label}
              </To>
            </p>
            <p className="kh-fine">
              {hero.describeLead} <To href={hero.describe.href}>{hero.describe.label}</To>.{" "}
              {hero.note}
            </p>
          </section>
        )}

        {tools.length > 0 && customers.show && <Marquee label="Tools people check" items={tools} />}

        <p className="kh-statement kh-rise">{footer.text}</p>

        {facts.show && (
          <section className="kh-in kh-facts" aria-label="At a glance">
            <ul hidden={figures.length === 0}>
              {figures.map((f) => (
                <li key={f.title} className="kh-rise">
                  <strong>
                    <Counter value={f.value} />
                  </strong>
                  <b>{f.label}</b>
                  <span>{f.text}</span>
                </li>
              ))}
            </ul>
            {sayings.map((f) => (
              <p key={f.title} className="kh-saying kh-rise">
                <strong>{f.title}.</strong> {f.text}
              </p>
            ))}
          </section>
        )}

        {how.show && (
          <section id="how" className="kh-in kh-sec" aria-labelledby="how-h">
            <HowTabs
              steps={how.steps}
              sample={samples.story}
              head={
                <header className="kh-head">
                  <h2 id="how-h" className="kh-h2">
                    {how.title}
                  </h2>
                  {how.text && <p className="kh-sub">{how.text}</p>}
                </header>
              }
            />
          </section>
        )}

        {customers.show && (
          <section id="customers" className="kh-in kh-sec" aria-labelledby="customers-h">
            <header className="kh-head kh-head--mid kh-rise">
              <h2 id="customers-h" className="kh-h2">
                {customers.title}
              </h2>
              {customers.text && <p className="kh-sub">{customers.text}</p>}
            </header>
            <div className="kh-two">
              {customers.groups.map((g) => (
                <article key={g.label} className="kh-duo kh-rise">
                  <div className="kh-duo-top">
                    <Pic src={g.image} className="kh-card-img" />
                    <h3>{g.label}</h3>
                    <ul className="kh-tags">
                      {g.tags.map((t) => (
                        <li key={t}>{t}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="kh-duo-foot">
                    <p className="kh-strong">{g.title}</p>
                    <p className="kh-muted">{g.text}</p>
                  </div>
                </article>
              ))}
            </div>
            <p className="kh-note">
              <To href={customers.noteLink.href}>{customers.noteLink.label}</To>
            </p>
            {customers.note && <p className="kh-muted kh-center">{customers.note}</p>}
          </section>
        )}

        {sample.show && (
          <section id="sample" className="kh-in kh-sec" aria-labelledby="sample-h">
            <div className="kh-split">
              <header className="kh-head kh-rise">
                <h2 id="sample-h" className="kh-h2">
                  {sample.title}
                </h2>
                {sample.text && <p className="kh-sub">{sample.text}</p>}
                <p className="kh-gap">
                  <a href={sample.button.href} className="kh-btn kh-btn--ink" download>
                    <Icon name="download" />
                    {sample.button.label}
                  </a>
                </p>
              </header>
              {sample.image ? (
                <Pic src={sample.image} className="kh-sample-img" />
              ) : (
                <div className="kh-frame kh-frame--sample">
                  <Glow />
                  <div className="kh-win" role="group" aria-label={hero.sampleLabel}>
                    <p className="kh-win-bar">
                      <span className="kh-chip">{hero.sampleLabel}</span>
                      <b>{hero.sampleTitle}</b>
                    </p>
                    <div className="kh-sample">
                      <p className="kh-muted">
                        Indicative assessment, not legal advice. AI-generated.
                      </p>
                      <Tally verdicts={samples.heroVerdicts} />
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
                            <span className="kh-vword">{VERDICT_WORD[row.v]}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {partners.show && (
          <section id="partners" className="kh-dark" aria-labelledby="partners-h">
            <div className="kh-in">
              <header className="kh-head kh-head--mid kh-rise">
                <h2 id="partners-h" className="kh-h2">
                  {partners.title}
                </h2>
                {partners.text && <p className="kh-sub">{partners.text}</p>}
              </header>
              <ul className="kh-bento">
                {partners.cards.map((c) => (
                  <li key={c.title} className="kh-rise">
                    <Pic src={c.image} className="kh-card-img" />
                    <h3>{c.title}</h3>
                    <p>{c.text}</p>
                  </li>
                ))}
                <li className="kh-rise">
                  <h3>{partners.expert.title}</h3>
                  <p>{partners.expert.text}</p>
                  <p className="kh-gap">
                    <To href={partners.expert.button.href} className="kh-btn kh-btn--glass">
                      {partners.expert.button.label}
                    </To>
                  </p>
                </li>
              </ul>
              <p className="kh-center kh-gap">
                <To href={partners.talk.href} className="kh-btn kh-btn--light">
                  {partners.talk.label}
                </To>
              </p>
            </div>
          </section>
        )}

        {pricing.show && (
          <section id="pricing" className="kh-in kh-sec" aria-labelledby="pricing-h">
            <header className="kh-head kh-head--mid kh-rise">
              <h2 id="pricing-h" className="kh-h2">
                {pricing.title}
              </h2>
              {pricing.text && <p className="kh-sub">{pricing.text}</p>}
            </header>
            <ul className="kh-three">
              {pricing.plans.map((p, i) => (
                <li
                  key={p.name}
                  className="kh-plan kh-rise"
                  data-main={i === 0 ? "true" : undefined}
                >
                  {i === 0 && <Glow />}
                  <h3>{p.name}</h3>
                  <p className="kh-price">{p.price}</p>
                  <p className="kh-plan-text">{p.text}</p>
                  <To
                    href={p.button.href}
                    className={`kh-btn ${i === 0 ? "kh-btn--light" : "kh-btn--white"}`}
                  >
                    {p.button.label}
                  </To>
                </li>
              ))}
            </ul>
          </section>
        )}

        {faq.show && (
          <section id="faq" className="kh-in kh-sec" aria-labelledby="faq-h">
            <div className="kh-faq">
              <header className="kh-head kh-rise">
                <h2 id="faq-h" className="kh-h2">
                  {faq.title}
                </h2>
              </header>
              <div className="kh-qa">
                {faq.items.map((item, i) => (
                  <details key={item.question} name="faq" open={i === 0}>
                    <summary>
                      <h3>{item.question}</h3>
                    </summary>
                    <p className="kh-muted">{item.answer}</p>
                  </details>
                ))}
              </div>
            </div>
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
        <div className="kh-cta-panel">
          <Glow />
          <p className="kh-cta-title">{nav.cta.label}</p>
          <p>{hero.note}</p>
          <To href={nav.cta.href} className="kh-btn kh-btn--light">
            {hero.primary.label}
          </To>
        </div>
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
          {/* A drawing of the name, not words to read: the footer's brand line already says it. */}
          <div className="kh-wordmark" aria-hidden="true" data-name={brand.name} />
          <p className="kh-foot-line">
            <span>{footer.line}</span>
            <span>{footer.side}</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
