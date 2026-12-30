"use client";
// The shared parts: verdict discs, buttons, fields, dialogs, tabs. Used by every page.
import { PRODUCT_NAME } from "../lib/brand";
import Link from "next/link";
import type { ComponentProps, ElementType, ReactNode, RefObject } from "react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Icon, type IconName } from "./icons";
import { Logo } from "./ring";
import { type Reply, type Verdict, WORD, tally } from "./words";

const GLYPH: Record<Verdict, string> = {
  applies: "M5 10.5l3.6 3.6L15.2 6.5",
  "cannot-tell": "M7.6 7.8a2.5 2.5 0 1 1 3.4 2.4c-.7.3-1 .8-1 1.500v.4 M10 14.700v.1",
  "does-not-apply": "M6 10h8",
};
/** One verdict as a disc: filled with a tick, outlined with a question mark, or pale with a dash. Always beside its word. */
export function Mark({ verdict }: { verdict: Verdict }) {
  return (
    <svg className={`mark mark-${verdict}`} viewBox="0 0 20 20" aria-hidden="true">
      <path d={GLYPH[verdict]} />
    </svg>
  );
}
export const Says = ({ verdict }: { verdict: Verdict }) => (
  <span className="says">
    <Mark verdict={verdict} />
    {WORD[verdict]}
  </span>
);

/** How many rules apply, as a plain figure for lists. The full count is said to screen readers. */
type Counted = Parameters<typeof tally>[0];
export const Figure = ({ of }: { of: Counted }) => (
  <p className="figure">
    <span aria-hidden="true">
      <b>{of.applies}</b>
      {of.applies === 1 ? "applies" : "apply"}
    </span>
    <span className="sr">{tally(of)}</span>
  </p>
);
export const Counts = ({ of }: { of: Counted }) => (
  <dl className="counts">
    {(
      [
        ["applies", of.applies],
        ["cannot-tell", of.cannotTell],
        ["does-not-apply", of.doesNotApply],
      ] as [Verdict, number][]
    ).map(([v, n]) => (
      <div key={v}>
        <dt>
          <Says verdict={v} />
        </dt>
        <dd>{n}</dd>
      </div>
    ))}
  </dl>
);

/** A button that is only a picture. Its name shows on hover and on focus. */
export const IconBtn = ({
  icon,
  tip,
  about,
  ...rest
}: Omit<BtnProps, "icon" | "children"> & { icon: IconName; tip: string; about: string }) => (
  <Btn
    small
    kind="quiet"
    icon={icon}
    data-tip={tip}
    aria-label={`${tip}${about}`}
    {...rest}
    className="btn-icon"
  />
);

/* ---------- notifications ---------- */
interface Way {
  label: string;
  href: string;
}
interface Note {
  id: number;
  text: string;
  way?: Way | undefined;
  gone?: boolean;
}
let tell: (text: string, way?: Way) => void = () => {};
/** Says that something was done. It leaves by itself. */
export const toast = (text: string, way?: Way) => tell(text, way);
export function Toasts() {
  const [notes, set] = useState<Note[]>([]),
    box = useRef<HTMLDivElement>(null),
    next = useRef(0),
    held = useRef(false),
    drop = (id: number) => {
      set((all) => all.map((n) => (n.id === id ? { ...n, gone: true } : n)));
      setTimeout(() => set((all) => all.filter((n) => n.id !== id)), 200);
    };
  useEffect(() => {
    tell = (text, way) => {
      const id = ++next.current;
      set((all) => [...all.filter((n) => n.text !== text), { id, text, way }].slice(-3));
      const leave = () => (held.current ? setTimeout(leave, 1500) : drop(id));
      setTimeout(leave, way ? 9000 : 5000);
    };
    return () => {
      tell = () => {};
    };
  }, []);
  useEffect(() => {
    const el = box.current!;
    if (!el.showPopover) return;
    if (el.matches(":popover-open")) el.hidePopover();
    if (notes.length) el.showPopover();
  }, [notes.at(-1)?.id, notes.length > 0]); // shown again so it lies above an open dialog
  return (
    <>
      <p className="sr" role="status">
        {notes.at(-1)?.text}
      </p>
      <div
        className="toasts"
        ref={box}
        popover="manual"
        onPointerEnter={() => {
          held.current = true;
        }}
        onPointerLeave={() => {
          held.current = false;
        }}
      >
        {notes.map((n) => (
          <div className="toast" key={n.id} data-gone={n.gone || undefined}>
            <Icon name="check" />
            <span>{n.text}</span>
            {n.way && (
              <a href={n.way.href} onClick={() => drop(n.id)}>
                {n.way.label}
              </a>
            )}
            <button
              type="button"
              aria-label={`Dismiss: ${n.text}`}
              onClick={() => {
                held.current = false;
                drop(n.id);
              }}
            >
              <Icon name="close" />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}

/** The owner's own picture (set at /expert/website) stands in for the drawn logo. */
export const Wordmark = ({
  href = "/",
  name = PRODUCT_NAME,
  logo = "",
}: {
  href?: string;
  name?: string;
  logo?: string;
}) => (
  <Link className="wordmark" href={href} aria-label={`${name}, front page`}>
    {logo ? (
      // eslint-disable-next-line @next/next/no-img-element -- an uploaded picture, served by /media
      <img className="wordmark-img" src={logo} alt="" />
    ) : (
      <Logo />
    )}
    <span aria-hidden="true">{name}</span>
  </Link>
);
type BtnProps = ComponentProps<"button"> & {
  kind?: "main" | "line" | "quiet" | "stop";
  busy?: boolean | undefined;
  small?: boolean;
  back?: boolean;
  icon?: IconName;
};
/** A busy button stays focusable and says so, instead of vanishing from the keyboard's path. */
export function Btn({
  kind = "line",
  busy,
  small,
  back,
  icon,
  children,
  onClick,
  className: extra,
  ...rest
}: BtnProps) {
  return (
    <button
      type="button"
      {...rest}
      className={`btn btn-${kind}${small ? " btn-small" : ""}${extra ? ` ${extra}` : ""}`}
      aria-disabled={busy || undefined}
      aria-busy={busy || undefined}
      onClick={(e) => {
        if (busy) {
          e.preventDefault();
          return;
        }
        onClick?.(e);
      }}
    >
      {busy && icon ? (
        <i className="busy" aria-hidden="true" />
      ) : (
        (back || icon) && <Icon name={icon ?? "back"} />
      )}
      {children}
      {busy && !icon && <i className="busy" aria-hidden="true" />}
    </button>
  );
}
export const Fault = ({ id, children }: { id?: string; children?: ReactNode }) =>
  children ? (
    <p className="fault" role="alert" id={id}>
      {children}
    </p>
  ) : null;

/** A labelled field. `fault` is shown under it and tied to it. */
export function Field({
  label,
  hint,
  fault,
  as = "input",
  children,
  wide,
  inputRef,
  ...rest
}: {
  label: ReactNode;
  hint?: ReactNode;
  fault?: string | undefined;
  as?: "input" | "textarea" | "select";
  children?: ReactNode;
  wide?: boolean;
  inputRef?: RefObject<HTMLElement | null>;
} & Record<string, unknown>) {
  const auto = useId(),
    id = typeof rest.id === "string" ? rest.id : auto,
    Tag = as as ElementType;
  return (
    <div className={`field${wide ? " field-wide" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {hint && (
        <p className="hint" id={`${id}-h`}>
          {hint}
        </p>
      )}
      <Tag
        {...rest}
        id={id}
        ref={inputRef}
        aria-invalid={fault ? true : undefined}
        aria-describedby={
          [hint && `${id}-h`, fault && `${id}-f`].filter(Boolean).join(" ") || undefined
        }
      >
        {children}
      </Tag>
      <Fault id={`${id}-f`}>{fault}</Fault>
    </div>
  );
}
export function Tick({ label, ...rest }: { label: ReactNode } & ComponentProps<"input">) {
  return (
    <label className="tick">
      <input type="checkbox" {...rest} />
      <i aria-hidden="true" />
      <span>{label}</span>
    </label>
  );
}

export function Dialog({
  open,
  title,
  onClose,
  children,
  side,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  side?: boolean;
}) {
  const box = useRef<HTMLDialogElement>(null),
    id = useId(),
    kept = useRef({ title, children }),
    [there, setThere] = useState(open);
  if (open) kept.current = { title, children }; // what was on it stays while it leaves
  useEffect(() => {
    const d = box.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    if (open) {
      setThere(true);
      return;
    }
    const t = setTimeout(() => setThere(false), 220);
    return () => clearTimeout(t);
  }, [open]);
  return (
    <dialog
      ref={box}
      className={side ? "dialog dialog-side" : "dialog"}
      aria-labelledby={id}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === box.current) onClose();
      }}
    >
      {(open || there) && (
        <div className="dialog-in">
          <div className="dialog-head">
            <h2 id={id}>{kept.current.title}</h2>
            <button type="button" className="close" onClick={onClose} aria-label="Close">
              <Icon name="close" />
            </button>
          </div>
          <div className="dialog-body">{kept.current.children}</div>
        </div>
      )}
    </dialog>
  );
}
interface Ask {
  title: string;
  text: ReactNode;
  yes: string;
  no?: string;
  stop?: boolean;
}
let put: ((a: (Ask & { done: (ok: boolean) => void }) | undefined) => void) | undefined;
/** Asks before something that matters. Resolves to what the person chose. */
export const ask = (question: Ask) =>
  new Promise<boolean>((done) => {
    if (put) put({ ...question, done });
    else done(true);
  });
export function Asker() {
  const [now, set] = useState<Ask & { done: (ok: boolean) => void }>();
  useEffect(() => {
    put = set;
    return () => {
      put = undefined;
    };
  }, []);
  const end = (ok: boolean) => {
    now?.done(ok);
    set(undefined);
  };
  return (
    <Dialog open={!!now} title={now?.title ?? ""} onClose={() => end(false)}>
      {now && (
        <>
          <p>{now.text}</p>
          <div className="acts">
            <Btn kind={now.stop ? "stop" : "main"} onClick={() => end(true)}>
              {now.yes}
            </Btn>
            <Btn onClick={() => end(false)}>{now.no ?? "Cancel"}</Btn>
          </div>
        </>
      )}
    </Dialog>
  );
}
/** Runs one request at a time and holds what it said. */
export function useCall() {
  const [busy, setBusy] = useState(false),
    [problem, setProblem] = useState(""),
    alive = useRef(true),
    on = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  async function run<T>(work: () => Promise<Reply<T>>): Promise<Reply<T> | undefined> {
    if (on.current) return undefined;
    on.current = true;
    setBusy(true);
    setProblem("");
    const reply = await work();
    on.current = false;
    if (alive.current) {
      setBusy(false);
      if (!reply.ok) setProblem(reply.problem);
    }
    return reply;
  }
  return { busy, problem, setProblem, run };
}
export function useFocus<T extends HTMLElement>(when: unknown) {
  const ref = useRef<T>(null),
    first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ref.current?.focus({ preventScroll: true });
  }, [when]);
  return ref;
}
export function useWide(query = "(min-width: 960px)") {
  const [wide, set] = useState(false);
  useEffect(() => {
    const m = matchMedia(query),
      f = () => set(m.matches);
    f();
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, [query]);
  return wide;
}
export function CopyText({ text, label = "Copy text" }: { text: string; label?: string }) {
  const [state, set] = useState<"" | "done" | "failed">("");
  return (
    <>
      <Btn
        small
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            set("done");
            setTimeout(() => set(""), 2500);
          } catch {
            set("failed");
          }
        }}
      >
        {state === "done" ? "Copied" : label}
      </Btn>
      <span role="status" className="sr">
        {state === "done" ? "Copied" : ""}
      </span>
      {state === "failed" && (
        <Fault>Could not copy. Select the text above and copy it by hand.</Fault>
      )}
    </>
  );
}
export function download(name: string, type: string, data: BlobPart) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export const Empty = ({
  title,
  icon = "inbox",
  children,
}: {
  title: string;
  icon?: IconName;
  children?: ReactNode;
}) => (
  <div className="empty">
    <span className="empty-i">
      <Icon name={icon} />
    </span>
    <h2>{title}</h2>
    {children}
  </div>
);
/** Slides a marker under the chosen item instead of switching it on and off. The first placement does not move. */
export function useSlide<T extends HTMLElement>(value: unknown, chosen: string) {
  const box = useRef<T>(null);
  useLayoutEffect(() => {
    const el = box.current!,
      place = () => {
        const on = el.querySelector<HTMLElement>(chosen);
        if (!on) return;
        el.style.setProperty("--x", `${on.offsetLeft}px`);
        el.style.setProperty("--w", `${on.offsetWidth}px`);
        el.style.setProperty("--y", `${on.offsetTop}px`);
        el.style.setProperty("--h", `${on.offsetHeight}px`);
        requestAnimationFrame(() => el.classList.add("slides"));
      };
    place();
    const w = new ResizeObserver(place);
    w.observe(el);
    return () => w.disconnect();
  }, [value]);
  return box;
}
/** A set of views, one shown at a time, with arrow keys. */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: readonly (readonly [T, ReactNode])[];
  value: T;
  onChange: (t: T) => void;
  label: string;
}) {
  const move = (e: React.KeyboardEvent) => {
    const i = tabs.findIndex(([t]) => t === value),
      n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (n === undefined) return;
    e.preventDefault();
    const t = tabs[(n + tabs.length) % tabs.length]![0];
    onChange(t);
    document.getElementById(`tab-${t}`)?.focus();
  };
  const box = useSlide<HTMLDivElement>(value, "[aria-selected=true]");
  return (
    <div className="tabs" ref={box} role="tablist" aria-label={label} onKeyDown={move}>
      {tabs.map(([t, name]) => (
        <button
          key={t}
          type="button"
          role="tab"
          id={`tab-${t}`}
          aria-selected={t === value}
          aria-controls={`panel-${t}`}
          tabIndex={t === value ? 0 : -1}
          onClick={() => onChange(t)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
