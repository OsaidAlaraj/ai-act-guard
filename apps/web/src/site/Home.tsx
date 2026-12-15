import Link from "next/link";
import { Logo } from "../components/Logo";
import { ContactForm } from "./ContactForm";
import type { HomeDoc } from "./defaults";

const Pic = ({ src, className }: { src: string; className: string }) =>
  // eslint-disable-next-line @next/next/no-img-element -- an uploaded picture, served as it is
  src ? <img src={src} alt="" className={className} /> : null;

/** A link that stays on the page when it points at one of its sections. */
const To = ({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: string;
}) =>
  href.startsWith("/") ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <a href={href} className={className}>
      {children}
    </a>
  );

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
      {brand.logo ? <Pic src={brand.logo} className="site-logo" /> : <Logo />}
      {brand.name}
    </p>
  );
  return (
    <div className="site">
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
              {hero.image ? <Pic src={hero.image} className="site-hero-img" /> : <Web />}
              <div className="card site-sample">
                <p className="site-label">{hero.sampleLabel}</p>
                <ul className="site-rows">
                  {hero.sampleRows.map((row) => (
                    <li key={row.label}>
                      <span>{row.label}</span>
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
              {how.steps.map((s, i) => (
                <li key={s.title} data-first={i === 0}>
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
              {customers.note} <To href={customers.noteLink.href}>{customers.noteLink.label}</To>
            </p>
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
                <p className="muted small">{sample.note}</p>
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
            <p className="site-gap">
              <To href={partners.button.href} className="secondary site-btn">
                {partners.button.label}
              </To>
            </p>
            <div className="card site-expert">
              <div>
                <h3>{partners.expert.title}</h3>
                <p className="muted">{partners.expert.text}</p>
              </div>
              <To href={partners.expert.button.href} className="primary site-btn">
                {partners.expert.button.label}
              </To>
            </div>
          </section>
        )}

        {faq.show && (
          <section id="faq" className="site-in site-sec">
            <div className="site-faq">
              <div>
                <p className="site-kick">{faq.kicker}</p>
                <h2 className="site-h2">{faq.title}</h2>
              </div>
              <div>
                {faq.items.map((item) => (
                  <details key={item.question}>
                    <summary>{item.question}</summary>
                    <p>{item.answer}</p>
                  </details>
                ))}
              </div>
            </div>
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

/** The shape of a result, drawn behind the sample: a web with one lit area. */
function Web() {
  const ring = (r: number) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      return `${(r * Math.cos(a)).toFixed(0)},${(r * Math.sin(a)).toFixed(0)}`;
    }).join(" ");
  return (
    <svg className="site-web" viewBox="-200 -200 400 400" aria-hidden="true">
      {[60, 120, 180].map((r) => (
        <polygon key={r} points={ring(r)} />
      ))}
      <polygon className="lit" points="0,-150 100,-50 70,110 -20,90 -110,30 -80,-80" />
    </svg>
  );
}

/** Two report pages drawn in CSS, until the admin uploads a picture of the real one. */
function Pages() {
  return (
    <div className="site-pages" aria-hidden="true">
      <div className="site-paper back">
        <b>Your to-do list</b>
        <p>Add an AI notice</p>
        <p>Train staff</p>
        <p>Ask the vendor</p>
      </div>
      <div className="site-paper front">
        <p className="site-label">AI Act report</p>
        <b>Report</b>
        <p>Indicative assessment, not legal advice.</p>
        <p>Applies · Doesn’t apply · Can’t tell yet</p>
      </div>
    </div>
  );
}
