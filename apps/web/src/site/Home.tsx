// The front page. Every number and name on it comes from the rules engine; every word and picture
// from the admin's content.
import Link from "next/link";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { Page } from "../brightline/frames";
import { Glow } from "../brightline/glow";
import { Icon, type IconName } from "../brightline/icons";
import { ToolLogo } from "../brightline/logos";
import { BigLogo, Dial, Logo } from "../brightline/ring";
import { Says } from "../brightline/ui";
import { long } from "../brightline/dates";
import type { HomeSite } from "../server/home-site";
import type { HomeDoc } from "./defaults";
import { Contact, Count, How, Marks } from "./home-parts";
import { sizeClass } from "./text-size";

const far = (href: string) => href.replace(/^#/, "/#");
/** A link to another page, or to a section of the front page from any page. */
const To = ({
  href,
  className,
  children,
  ...rest
}: { href: string; className?: string; children: ReactNode } & Record<string, unknown>) =>
  /^(\/|#)/.test(href) ? (
    <Link href={far(href)} className={className} {...rest}>
      {children}
    </Link>
  ) : (
    <a href={href} className={className} {...rest}>
      {children}
    </a>
  );

/** The logo, the question and one button, in the middle, like the closing panel. */
function Hero({ doc }: { doc: HomeDoc }) {
  const { hero, nav } = doc;
  return (
    <section className="hero stage" aria-labelledby="hero-title">
      <Glow intro />
      <div className="hero-in">
        <BigLogo />
        <h1 id="hero-title" className={sizeClass(doc.sizes, "hero.title")}>
          {hero.title.split(" ").map((w, i) => (
            <Fragment key={i}>
              {i > 0 && " "}
              <span style={{ "--i": i } as CSSProperties}>{w}</span>
            </Fragment>
          ))}
        </h1>
        <To className="btn btn-main hero-go" href={nav.cta.href}>
          {nav.cta.label}
        </To>
      </div>
    </section>
  );
}
function Tools({ doc }: { doc: HomeDoc }) {
  const { customers } = doc,
    row = (copy: boolean) => (
      <ul aria-hidden={copy || undefined}>
        {customers.strip.map((t) => (
          <li key={t}>
            <ToolLogo name={t} />
            {t}
          </li>
        ))}
      </ul>
    );
  return (
    <section className="strip" aria-label="Examples of tools you can check">
      <p>Works for any AI tool. Examples, not customers:</p>
      <div
        className="strip-window"
        tabIndex={0}
        role="group"
        aria-label="Moving list, rest here to hold it"
      >
        <div className="strip-track">
          {row(false)}
          {row(true)}
        </div>
      </div>
    </section>
  );
}
/** The sentence brightens word by word as it is scrolled into view. */
function Facts({ doc }: { doc: HomeDoc }) {
  const { facts, footer } = doc,
    text = footer.text.split(" ");
  return (
    <section className="facts" aria-label="How it decides">
      <p className="say">
        {text.map((w, i) => (
          <span key={i} style={{ "--i": i } as CSSProperties}>
            {w}{" "}
          </span>
        ))}
      </p>
      <dl>
        {facts.items.map((f) => {
          const m = /^(\d+)\s+(.*)$/.exec(f.title);
          return (
            <div key={f.title}>
              <dt>
                {m ? (
                  <>
                    <b>
                      <Count to={Number(m[1])} />
                    </b>{" "}
                    {m[2]}
                  </>
                ) : (
                  f.title
                )}
              </dt>
              <dd>{f.text}</dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
/** One rule followed from the page's own words to the law, then its dates and what to ask. */
function Gets({ doc, site }: { doc: HomeDoc; site: HomeSite }) {
  const { gets } = doc,
    s = site.story,
    [one, two, three] = gets.cards;
  return (
    <section className="gets panel" aria-labelledby="gets-title">
      <header className="center">
        <h2 id="gets-title" className={sizeClass(doc.sizes, "gets.title")}>
          {gets.title}
        </h2>
        <p className={sizeClass(doc.sizes, "gets.text")}>{gets.text}</p>
      </header>
      <div className="gets-in">
        {one && (
          <article className="proof">
            <div>
              <h3>{one.title}</h3>
              <p>{one.text}</p>
            </div>
            <div className="proof-card">
              <p className="proof-t">
                <b>{s.title}</b>
                <Says verdict="applies" />
              </p>
              <blockquote>
                “{s.quote}”<small>What the page says</small>
              </blockquote>
              <i className="proof-link" aria-hidden="true">
                <Icon name="arrow" />
              </i>
              <p className="proof-law">
                {(s.source.excerpt ?? "").replace(/^2\. /, "")}
                <small>
                  {s.source.label}, from {s.from ? long(s.from) : "the date it applies"}
                </small>
              </p>
            </div>
          </article>
        )}
        <div className="gets-more">
          {gets.more.map((m) => (
            <article key={m.title}>
              <h3>{m.title}</h3>
              <p>{m.text}</p>
            </article>
          ))}
        </div>
        <div className="gets-side">
          {two && (
            <article>
              <h3>{two.title}</h3>
              <p>{two.text}</p>
              <ol className="dates">
                {s.tasks.slice(0, 2).map((t) => (
                  <li key={t.title}>
                    <b>{t.due ? t.due.replace("By ", "") : t.lane}</b>
                    <span>{t.title}</span>
                  </li>
                ))}
              </ol>
            </article>
          )}
          {three && (
            <article>
              <h3>{three.title}</h3>
              <p>{three.text}</p>
              <p className="asked">
                <Icon name="chat" />
                {s.vendor[0]}
              </p>
            </article>
          )}
        </div>
      </div>
    </section>
  );
}
function Sample({ doc, site }: { doc: HomeDoc; site: HomeSite }) {
  const { sample, brand } = doc,
    s = site.story,
    third = site.hero[2]!;
  return (
    <section className="sample tint" id="sample" aria-labelledby="sample-title">
      <div className="sample-say">
        {doc.sample.eyebrow && <p className="eyebrow">{doc.sample.eyebrow}</p>}
        <h2 id="sample-title" className={sizeClass(doc.sizes, "sample.title")}>
          {sample.title}
        </h2>
        <p className={sizeClass(doc.sizes, "sample.text")}>{sample.text}</p>
        <a className="btn btn-main" href={sample.button.href} download>
          <Icon name="download" />
          {sample.button.label}
        </a>
      </div>
      <div className="papers" aria-hidden="true">
        <i />
        <i />
        <div className="paper">
          <p className="paper-top">
            <Logo />
            {brand.name}
          </p>
          <Dial marks={third.marks}>
            <b>{third.applies}</b>
            <span>of {s.total}</span>
          </Dial>
          <p className="paper-h">{third.headline}</p>
          <small>Sample data, names invented</small>
        </div>
      </div>
    </section>
  );
}
function Roles({ doc, site }: { doc: HomeDoc; site: HomeSite }) {
  const { customers } = doc,
    pair = [site.hero[0]!, site.hero[1]!];
  return (
    <section className="roles" id="customers" aria-labelledby="roles-title">
      <header className="center">
        <h2 id="roles-title" className={sizeClass(doc.sizes, "customers.title")}>
          {customers.title}
        </h2>
        <p className={sizeClass(doc.sizes, "customers.text")}>{customers.text}</p>
      </header>
      <div>
        {customers.groups.map((g, i) => {
          const p = pair[i % 2]!;
          return (
            <article key={g.label}>
              <p className="kind">{g.label}</p>
              <p className="roles-n">
                <b>{p.applies}</b> of {site.story.total} rules apply
              </p>
              <Marks marks={p.marks} titles={site.titles} />
              <div>
                <h3>{g.title}</h3>
                <p>{g.text}</p>
                {p.cannotTell > 0 && (
                  <p className="hint">{p.cannotTell} more depend on missing facts.</p>
                )}
              </div>
            </article>
          );
        })}
      </div>
      <div className="center roles-compare">
        <h3>{customers.compare.title}</h3>
        <p>{customers.compare.text}</p>
      </div>
      <p className="center hint">The same CV screener, seen from both sides.</p>
      <p className="center">
        {customers.note} <To href={customers.noteLink.href}>{customers.noteLink.label}</To>
      </p>
    </section>
  );
}
const FACES = ["/people/osaid.jpg", "/people/mike.jpg"];
function People({ doc }: { doc: HomeDoc }) {
  const { stories } = doc;
  return (
    <section className="people panel" aria-labelledby="people-title">
      <header className="center">
        {stories.eyebrow && <p className="eyebrow">{stories.eyebrow}</p>}
        <h2 id="people-title">{stories.title}</h2>
        {stories.text && <p>{stories.text}</p>}
      </header>
      <div>
        {stories.people.map((p, i) => (
          <article key={p.name}>
            {/* eslint-disable-next-line @next/next/no-img-element -- an uploaded picture, served as it is */}
            <img
              src={p.image || FACES[i % 2]}
              alt={p.name}
              width="640"
              height="720"
              loading="lazy"
            />
            <div>
              <h3>
                {p.figure.split(" ").slice(0, -1).join(" ")} <em>{p.figure.split(" ").at(-1)}</em>
              </h3>
              <p>{p.quote}</p>
              <p className="who">
                <b>{p.name}</b> <small>{p.figureText}</small>
                <span>{p.role}</span>
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
const PARTNER: IconName[] = ["scale", "spark", "users"];
/** What the contact form says a message is about, for a button that leads to it. */
const KINDS = ["A law firm or legal adviser", "An AI Act adviser", "An association"];
function Partners({ doc }: { doc: HomeDoc }) {
  const { partners } = doc,
    { expert } = partners;
  return (
    <section className="partners" id="partners" aria-labelledby="partners-title">
      <header>
        {partners.eyebrow && <p className="eyebrow">{partners.eyebrow}</p>}
        <h2 id="partners-title" className={sizeClass(doc.sizes, "partners.title")}>
          {partners.title}
        </h2>
        <p className={sizeClass(doc.sizes, "partners.text")}>{partners.text}</p>
        <To className="btn btn-main" href={partners.button.href} data-kind={KINDS[0]}>
          {partners.button.label}
        </To>
      </header>
      <div>
        <dl>
          {partners.cards.map((c, i) => (
            <div key={c.title}>
              <dt>
                <Icon name={PARTNER[i % 3]!} />
                {c.label}
              </dt>
              <dd>
                <b>{c.title}</b> {c.text}{" "}
                <To className="partner-more" href={c.button.href} data-kind={KINDS[i]}>
                  {c.button.label}
                </To>
              </dd>
            </div>
          ))}
        </dl>
        <p className="partners-in">
          <span>
            <b>{expert.title}</b> {expert.text}
          </span>
          <To className="btn btn-line btn-small" href={expert.button.href}>
            {expert.button.label}
          </To>
        </p>
      </div>
    </section>
  );
}
function Pricing({ doc }: { doc: HomeDoc }) {
  const { pricing } = doc,
    kinds = [
      undefined,
      "A firm asking for a paid consultation",
      "A large company asking for a quote",
    ];
  return (
    <section className="pricing tint" id="pricing" aria-labelledby="pricing-title">
      <header className="center">
        {pricing.eyebrow && <p className="eyebrow">{pricing.eyebrow}</p>}
        <h2 id="pricing-title" className={sizeClass(doc.sizes, "pricing.title")}>
          {pricing.title}
        </h2>
        {pricing.text && <p className={sizeClass(doc.sizes, "pricing.text")}>{pricing.text}</p>}
      </header>
      <div>
        {pricing.plans.map((p, i) => (
          <article key={p.name} className={i === 1 ? "plan plan-dark" : "plan"}>
            {i === 1 && <Glow />}
            <h3>{p.name}</h3>
            <p className="price">{p.price}</p>
            <p>{p.text}</p>
            <ul>
              {p.features.map((f) => (
                <li key={f}>
                  <Icon name="check" />
                  {f}
                </li>
              ))}
            </ul>
            {p.note && <p className="plan-note">{p.note}</p>}
            <To
              className={`btn ${i === 1 ? "btn-main" : "btn-line"}`}
              href={p.button.href}
              data-kind={kinds[i]}
            >
              {p.button.label}
            </To>
          </article>
        ))}
      </div>
    </section>
  );
}
function Faq({ doc }: { doc: HomeDoc }) {
  const { faq } = doc;
  return (
    <section className="faq" id="faq" aria-labelledby="faq-title">
      <h2 id="faq-title" className={sizeClass(doc.sizes, "faq.title")}>
        {faq.title}
      </h2>
      {faq.text && <p className="faq-lead">{faq.text}</p>}
      <div>
        {faq.items.map((q) => (
          <details key={q.question} name="faq">
            <summary>{q.question}</summary>
            <p>{q.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
function ContactSection({ doc }: { doc: HomeDoc }) {
  const { contact } = doc;
  return (
    <section className="contact tint" id="contact" aria-labelledby="contact-title">
      <header>
        {contact.eyebrow && <p className="eyebrow">{contact.eyebrow}</p>}
        <h2 id="contact-title" className={sizeClass(doc.sizes, "contact.title")}>
          {contact.title}
        </h2>
        <p className={sizeClass(doc.sizes, "contact.text")}>{contact.text}</p>
        {contact.statement && <p>{contact.statement}</p>}
        <a href={`mailto:${contact.email}`}>{contact.email}</a>
      </header>
      <Contact words={contact} />
    </section>
  );
}
function Close({ doc }: { doc: HomeDoc }) {
  const { nav, hero } = doc;
  return (
    <section className="close" aria-labelledby="close-title">
      <Glow />
      <BigLogo />
      <h2 id="close-title">{nav.cta.label}</h2>
      <To className="btn btn-main" href={nav.cta.href}>
        {hero.primary.label}
      </To>
    </section>
  );
}
export function Home({ doc, site }: { doc: HomeDoc; site: HomeSite }) {
  return (
    <Page frame={doc} className="home" news>
      {doc.hero.show && <Hero doc={doc} />}
      {doc.customers.show && <Tools doc={doc} />}
      {doc.facts.show && <Facts doc={doc} />}
      {doc.how.show && <How how={doc.how} story={site.story} />}
      {doc.gets.show && <Gets doc={doc} site={site} />}
      {doc.sample.show && <Sample doc={doc} site={site} />}
      {doc.customers.show && <Roles doc={doc} site={site} />}
      {doc.stories.show && <People doc={doc} />}
      {doc.partners.show && <Partners doc={doc} />}
      {doc.pricing.show && <Pricing doc={doc} />}
      {doc.faq.show && <Faq doc={doc} />}
      {doc.contact.show && <ContactSection doc={doc} />}
      <Close doc={doc} />
    </Page>
  );
}
