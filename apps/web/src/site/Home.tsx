import Link from "next/link";
import { Logo } from "../components/Logo";
import { ContactForm } from "./ContactForm";
import { Reveal } from "./Reveal";
import { SectionLink } from "./SectionLink";
import type { HomeDoc } from "./defaults";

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
  children: string;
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

const verdictClass = (label: string) =>
  label === "Applies" ? "a" : label.startsWith("Can") ? "o" : "";

function Head({ kicker, title, text }: { kicker: string; title: string; text?: string }) {
  return (
    <>
      <p className="site-kick">{kicker}</p>
      <h2 className="site-h2">{title}</h2>
      {text && <p className="site-sub">{text}</p>}
    </>
  );
}

/** The front page: one page, every word and picture from the admin's content. */
export function Home({ doc }: { doc: HomeDoc }) {
  const { brand, nav, hero, facts, how, customers, sample, partners, faq, contact, footer } = doc;
  const Brand = () => (
    <p className="brand">
      <Link href="/" replace className="brand-home" aria-label={`${brand.name}, front page`}>
        {brand.logo ? <Pic src={brand.logo} className="site-logo" /> : <Logo />}
        {brand.name}
      </Link>
    </p>
  );
  return (
    <div className="site">
      <Reveal />
      <header className="site-nav">
        <div className="site-in">
          <Brand />
          <nav aria-label="Sections" className="site-links">
            {nav.links.map((l) => (
              <To key={l.label} href={l.href}>
                {l.label}
              </To>
            ))}
          </nav>
          <To href={nav.signIn.href} className="site-ghost">
            {nav.signIn.label}
          </To>
          <To href={nav.cta.href} className="primary site-btn">
            {nav.cta.label}
          </To>
          <details className="site-menu">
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
          <section className="site-in site-hero" aria-labelledby="hero-title">
            <div className="site-hero-text">
              <p className="site-kick">{hero.kicker}</p>
              <h1 id="hero-title">{hero.title}</h1>
              <p className="site-lede">{hero.text}</p>
              <div className="site-actions">
                <To href={hero.primary.href} className="primary big site-btn">
                  {hero.primary.label}
                </To>
                <To href={hero.secondary.href} className="secondary big site-btn">
                  {hero.secondary.label}
                </To>
              </div>
              <p className="muted small">{hero.note}</p>
            </div>
            <div className="site-hero-art">
              {hero.image && <Pic src={hero.image} className="site-hero-img" />}
              <div className="card site-sample">
                <p className="site-label">{hero.sampleLabel}</p>
                <h2 className="site-sample-title">{hero.sampleTitle}</h2>
                <p className="muted small">Indicative assessment, not legal advice.</p>
                <ul className="site-rows">
                  {hero.sampleRows.map((row) => (
                    <li key={row.label}>
                      <span>
                        <b>{row.label}</b>
                        <span className="site-why">{row.why}</span>
                      </span>
                      <span className={`site-tag ${verdictClass(row.verdict)}`}>{row.verdict}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        )}

        {facts.show && (
          <section className="site-in" aria-label="At a glance">
            <ul className="site-facts">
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
          <section id="how" className="site-in site-sec" aria-labelledby="how-h">
            <Head kicker={how.kicker} title={how.title} text={how.text} />
            <ol className="site-path">
              {how.steps.map((s) => (
                <li key={s.title}>
                  <h3>{s.title}</h3>
                  <p>{s.text}</p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {customers.show && (
          <section id="customers" className="site-in site-sec">
            <Head kicker={customers.kicker} title={customers.title} text={customers.text} />
            <div className="site-two">
              {customers.groups.map((g) => (
                <article key={g.title} className="card">
                  <Pic src={g.image} className="site-card-img" />
                  <p className="site-label">{g.label}</p>
                  <h3>{g.title}</h3>
                  <p className="muted">{g.text}</p>
                  <ul className="site-tags">
                    {g.tags.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <p className="muted site-note">
              <To href={customers.noteLink.href}>{customers.noteLink.label}</To>
            </p>
            {customers.note && <p className="site-phase">{customers.note}</p>}
          </section>
        )}

        {sample.show && (
          <section id="sample" className="site-in site-sec">
            <div className="site-split">
              <div>
                <Head kicker={sample.kicker} title={sample.title} text={sample.text} />
                <p className="site-gap">
                  <a href={sample.button.href} className="primary site-btn" download>
                    {sample.button.label}
                  </a>
                </p>
              </div>
              {sample.image ? <Pic src={sample.image} className="site-sample-img" /> : <Pages />}
            </div>
          </section>
        )}

        {partners.show && (
          <section id="partners" className="site-in site-sec">
            <Head kicker={partners.kicker} title={partners.title} text={partners.text} />
            <ul className="site-three">
              {partners.cards.map((c) => (
                <li key={c.title} className="card">
                  <Pic src={c.image} className="site-card-img" />
                  <h3>{c.title}</h3>
                  <p className="muted">{c.text}</p>
                </li>
              ))}
            </ul>
            <p className="site-gap site-cta-row">
              <To href={partners.talk.href} className="primary site-btn">
                {partners.talk.label}
              </To>
            </p>
            <div className="card site-expert">
              <div>
                <h3>{partners.expert.title}</h3>
                <p className="muted">{partners.expert.text}</p>
              </div>
              <To href={partners.expert.button.href} className="site-quiet">
                {partners.expert.button.label}
              </To>
            </div>
          </section>
        )}

        {faq.show && (
          <section id="faq" className="site-in site-sec">
            <Head kicker={faq.kicker} title={faq.title} />
            <ul className="site-qa">
              {faq.items.map((item) => (
                <li key={item.question} className="card">
                  <h3>{item.question}</h3>
                  <p className="muted">{item.answer}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {contact.show && (
          <section id="contact" className="site-in site-sec">
            <div className="card site-contact">
              <div>
                <Head kicker={contact.kicker} title={contact.title} text={contact.text} />
                <p className="site-mail">{contact.email}</p>
                <p className="muted">{contact.place}</p>
              </div>
              <ContactForm words={contact} />
            </div>
          </section>
        )}
      </main>

      <footer className="site-foot">
        <div className="site-in">
          <div className="site-foot-grid">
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
          <p className="site-foot-line">
            <span>{footer.line}</span>
            <span>{footer.side}</span>
          </p>
        </div>
      </footer>
    </div>
  );
}

/** Two report pages drawn in CSS, until the admin uploads a picture of the real one. */
/** Two real pages of the sample PDF, rendered from /sample-report.pdf. */
function Pages() {
  return (
    <div className="site-pages" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="site-paper back" src="/sample/cover.png" alt="" width={794} height={1123} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="site-paper front"
        src="/sample/verdicts.png"
        alt=""
        width={794}
        height={1123}
      />
    </div>
  );
}
