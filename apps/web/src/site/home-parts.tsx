"use client";
// The parts of the front page that move or take input. Everything else on it is plain markup.
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import { Glow } from "../brightline/glow";
import { Icon } from "../brightline/icons";
import { Dial } from "../brightline/ring";
import { Btn, Fault, Field, Mark, useCall, useWide } from "../brightline/ui";
import type { HomeSite } from "../server/home-site";
import type { HomeDoc } from "./defaults";

const nMarks = (marks: string, m: string) => [...marks].filter((x) => x === m).length;

/** Counts up the first time it is seen. It is printed in full before any script. */
export function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const see = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        see.disconnect();
        const from = performance.now();
        const step = (now: number) => {
          const t = Math.min(1, (now - from) / 900);
          el.textContent = String(Math.round(to * (1 - (1 - t) ** 3)));
          if (t < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
      },
      { threshold: 1 },
    );
    see.observe(el);
    return () => {
      see.disconnect();
      cancelAnimationFrame(frame);
      el.textContent = String(to);
    };
  }, [to]);
  return <span ref={ref}>{to}</span>;
}

const OF_MARK: Record<string, string> = { a: "Applies", u: "Can’t tell yet", d: "Doesn’t apply" };
/** One line per rule. The lines rise under the pointer, and the nearest one says which rule it is. */
export function Marks({ marks, titles }: { marks: string; titles: readonly string[] }) {
  const [on, setOn] = useState<number>(),
    all = [...marks];
  const at = (e: React.PointerEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    setOn(
      Math.max(
        0,
        Math.min(all.length - 1, Math.round(((e.clientX - r.left) / r.width) * (all.length - 1))),
      ),
    );
  };
  return (
    <div
      className="roles-row"
      aria-hidden="true"
      onPointerMove={at}
      onPointerDown={at}
      onPointerLeave={() => setOn(undefined)}
    >
      {all.map((m, n) => (
        <i
          key={n}
          data-m={m}
          data-on={n === on || undefined}
          style={
            on === undefined
              ? undefined
              : ({ "--up": Math.max(0, 1 - Math.abs(n - on) / 5).toFixed(2) } as CSSProperties)
          }
        />
      ))}
      {on !== undefined && (
        <span style={{ "--at": on / (all.length - 1) } as CSSProperties}>
          <b>{titles[on]}</b>
          {OF_MARK[all[on]!]}
        </span>
      )}
    </div>
  );
}

const SAY = ["rules still open", "still open", "rules apply"] as const;
/** Three steps beside one window. They play through once when seen; after that the reader picks. */
export function How({ how, story: s }: { how: HomeDoc["how"]; story: HomeSite["story"] }) {
  const [at, setAt] = useState(0),
    list = useRef<HTMLOListElement>(null),
    played = useRef(false),
    picked = useRef(false),
    wide = useWide("(min-width: 900px)"),
    step = Math.min(at, 2);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timers: number[] = [];
    const see = new IntersectionObserver(
      ([e]) => {
        if (!e!.isIntersecting || played.current) return;
        played.current = true;
        timers = [1, 2].map((n) =>
          window.setTimeout(
            () => setAt((now) => (!picked.current && now === n - 1 ? n : now)),
            n * 2300,
          ),
        );
      },
      { threshold: 0.6 },
    );
    see.observe(list.current!);
    return () => {
      see.disconnect();
      timers.forEach(clearTimeout);
    };
  }, []);
  const shots: ReactNode[] = [
    <div key="l" className="shot shot-link">
      <p>Paste a link to the tool</p>
      <span className="shot-field">
        <Icon name="link" />
        <span className="shot-type">https://screenwise.example</span>
      </span>
      <span className="shot-btn">Check this tool</span>
    </div>,
    <div key="a" className="shot shot-ask">
      <p>{s.basis.question}</p>
      <span className="shot-opt">
        <i />
        {s.basis.answer}
      </span>
      <blockquote>
        “{s.quote}”<small>What the page says</small>
      </blockquote>
    </div>,
    <div key="r" className="shot shot-list">
      <p>
        {s.applies} of {s.total} rules apply to {s.tool}
      </p>
      <ul>
        {s.picks.map((p, i) => (
          <li key={p.title} style={{ "--i": i } as CSSProperties}>
            <Mark verdict="applies" />
            <span>{p.title}</span>
            <small>{p.article}</small>
          </li>
        ))}
      </ul>
    </div>,
  ];
  const marks = s.stages[step]!,
    n = nMarks(marks, step === 2 ? "a" : "u");
  return (
    <section className="how" id="how" aria-labelledby="how-title">
      <header className="center">
        <h2 id="how-title">{how.title}</h2>
        <p>{how.text}</p>
      </header>
      <div className="how-in">
        <ol ref={list}>
          {how.steps.map((x, i) => (
            <li key={x.title} data-on={at === i || undefined}>
              <h3>
                {wide ? (
                  <button
                    type="button"
                    aria-pressed={at === i}
                    onClick={() => {
                      played.current = picked.current = true;
                      setAt(i);
                    }}
                  >
                    {x.title}
                  </button>
                ) : (
                  x.title
                )}
              </h3>
              <p>{x.text}</p>
              <div className="how-small">{shots[i % 3]}</div>
            </li>
          ))}
        </ol>
        <div className="how-stage" aria-hidden="true">
          <Glow />
          <Dial marks={marks}>
            <b>{n}</b>
            <span>{SAY[step]}</span>
          </Dial>
          <div className="how-shot" key={step}>
            {shots[step]}
          </div>
        </div>
      </div>
      {how.button && (
        <p className="center">
          <a className="btn btn-main" href={how.button.href}>
            {how.button.label}
          </a>
        </p>
      )}
      <p className="hint center">
        {s.tool} is an invented CV screener. The numbers come from the rules the check uses.
      </p>
    </section>
  );
}

/** The contact form. What is sent reaches the admin's inbox; it is never shown back as HTML. */
export function Contact({ words: contact }: { words: HomeDoc["contact"] }) {
  const { busy, problem, run, setProblem } = useCall(),
    [sent, setSent] = useState<{ name: string; email: string; message: string }>(),
    [faults, setFaults] = useState<Record<string, string>>({}),
    done = useRef<HTMLHeadingElement>(null),
    form = useRef<HTMLFormElement>(null);
  const [kind, setKind] = useState(contact.kinds[0]!);
  // A button elsewhere on the page can say what the message is about.
  useEffect(() => {
    const f = (e: MouseEvent) => {
      const k = (e.target as Element).closest?.("[data-kind]")?.getAttribute("data-kind");
      if (k) setKind(k);
    };
    document.addEventListener("click", f);
    return () => document.removeEventListener("click", f);
  }, []);
  useEffect(() => {
    if (sent) done.current?.focus();
  }, [sent]);
  async function submit(e: FormEvent) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(form.current!)) as Record<string, string>,
      wrong: Record<string, string> = {};
    if (!f.name!.trim()) wrong.name = "Enter your name.";
    if (!/^\S+@\S+\.\S+$/.test(f.email!.trim()))
      wrong.email = "Enter an email address, such as you@company.example.";
    if (!f.message!.trim()) wrong.message = "Write a message.";
    setFaults(wrong);
    setProblem("");
    const first = Object.keys(wrong)[0];
    if (first) {
      setProblem(contact.validation);
      form.current!.querySelector<HTMLElement>(`[name=${first}]`)!.focus();
      return;
    }
    // The optional website goes with the message, as plain text (the form has no field for it on the server).
    const url = (f.url ?? "").trim();
    if (url) f.message = `${f.message!.trim()}\n\nWebsite: ${url}`;
    delete f.url;
    const reply = await run(async () => {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(f),
      }).catch(() => undefined);
      if (response?.ok) return { ok: true as const, value: undefined };
      const problem =
        response?.status === 429
          ? "You have written a few times already. Try again later."
          : response?.status === 400
            ? ((await response.json().catch(() => ({}))) as { problem?: string }).problem ||
              contact.validation
            : contact.error;
      return { ok: false as const, problem };
    });
    if (reply?.ok)
      setSent({ name: f.name!.trim(), email: f.email!.trim(), message: f.message!.trim() });
  }
  return sent ? (
    <div className="contact-done" role="status">
      <i aria-hidden="true">
        <Icon name="check" />
      </i>
      <h3 ref={done} tabIndex={-1}>
        Thank you, {sent.name}.
      </h3>
      <p>{contact.thanks}</p>
      <dl>
        <div>
          <dt>Reply to</dt>
          <dd>{sent.email}</dd>
        </div>
        <div>
          <dt>You wrote</dt>
          <dd>{sent.message}</dd>
        </div>
      </dl>
      <div className="acts">
        <a className="btn btn-main" href="/check">
          Check a tool meanwhile
        </a>
        <Btn kind="quiet" onClick={() => setSent(undefined)}>
          Write another message
        </Btn>
      </div>
    </div>
  ) : (
    <form ref={form} onSubmit={(e) => void submit(e)} noValidate>
      <p className="hint">All fields are required except the website.</p>
      <Field
        label={contact.nameLabel}
        placeholder={contact.namePlaceholder}
        name="name"
        maxLength={120}
        autoComplete="name"
        required
        fault={faults.name}
      />
      <Field
        label={contact.emailLabel}
        placeholder={contact.emailPlaceholder}
        name="email"
        type="email"
        maxLength={200}
        autoComplete="email"
        required
        fault={faults.email}
      />
      <Field
        label={contact.kindLabel}
        name="kind"
        as="select"
        value={kind}
        onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setKind(e.target.value)}
        wide
      >
        {contact.kinds.map((k) => (
          <option key={k}>{k}</option>
        ))}
      </Field>
      <Field
        label={contact.messageLabel}
        placeholder={contact.messagePlaceholder}
        name="message"
        as="textarea"
        rows={5}
        maxLength={3000}
        required
        fault={faults.message}
        wide
      />
      <Field
        label={`${contact.websiteLabel} (optional)`}
        placeholder={contact.websitePlaceholder}
        name="url"
        type="url"
        maxLength={200}
        autoComplete="url"
        wide
      />
      <label className="trap" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <p className="hint">{contact.privacy}</p>
      <Fault>{problem}</Fault>
      <Btn kind="main" type="submit" busy={busy}>
        {contact.button}
      </Btn>
    </form>
  );
}
