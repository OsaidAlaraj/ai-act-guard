"use client";

import { useId, useLayoutEffect, useRef, useState, useTransition } from "react";
import { Btn, Fault, Tick, ask, toast } from "../../brightline/ui";
import { fieldIdOf } from "./field-id";
import { resetPage, savePage, undoPublish, uploadImage } from "./admin-actions";
import { useLeaveWarning } from "./Unsaved";
import { normalSize, SIZE_CHOICES } from "../../site/text-size";

type Node = string | boolean | Node[] | { [key: string]: Node };
type Path = readonly (string | number)[];

const IMAGE_KEY = /(image|logo)$/i;
/** Keys whose value is one line by nature: a newline in a link address is wrong. */
const ONE_LINE = new Set(["href"]);
/** Words people write at length get a larger box. */
const LONG_KEYS = new Set([
  "text",
  "answer",
  "intro",
  "status",
  "privacy",
  "thanks",
  "line",
  "side",
]);

/** Words an editor reads better than the key they are stored under. */
const NAMES: Readonly<Record<string, string>> = {
  href: "Link address",
  faq: "FAQ",
  nav: "Navigation",
  cta: "Button",
};

const humanize = (key: string) =>
  NAMES[key] ??
  key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase())
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase());

/** A copy of a list item's shape with every word cleared, for "Add". */
function blank(shape: Node): Node {
  if (typeof shape === "string") return "";
  if (typeof shape === "boolean") return shape;
  if (Array.isArray(shape)) return [];
  return Object.fromEntries(Object.entries(shape).map(([k, v]) => [k, blank(v)]));
}

function put(root: Node, path: Path, value: Node): Node {
  if (path.length === 0) return value;
  const [head, ...rest] = path;
  if (Array.isArray(root)) {
    return root.map((item, i) => (i === head ? put(item, rest, value) : item));
  }
  const object = root as { [key: string]: Node };
  return { ...object, [head as string]: put(object[head as string]!, rest, value) };
}

function at(root: Node, path: Path): Node {
  return path.reduce<Node>((node, key) => (node as never)[key as never], root);
}

export function ContentEditor({
  page,
  initial,
  shape,
  viewHref,
}: {
  page: string;
  initial: Node;
  shape: Node;
  viewHref: string;
}) {
  const [doc, setDoc] = useState<Node>(initial);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState("");
  const [part, setPart] = useState(() => Object.keys(initial as object)[0] ?? "");
  const [busy, start] = useTransition();
  const edits = useRef(0);

  useLeaveWarning(dirty);

  const change = (path: Path, value: Node) => {
    edits.current += 1;
    setDoc((d) => put(d, path, value));
    setDirty(true);
    setMessage("");
  };
  const shapeAt = (path: Path) => at(shape, path);
  // The text sizes live in one map beside the page; the control sits next to each text it sizes.
  const sizes = ((doc as { sizes?: Record<string, string> }).sizes ?? {}) as Record<string, string>;

  /** Takes the person to the field a refusal is about, and marks it until it is edited. */
  const mark = (problem: string) => {
    const id = fieldIdOf(problem);
    if (!id) return;
    // Show the section the refusal is about, then take the person to the field.
    const section = id.split("-")[1];
    if (section) setPart(section);
    setTimeout(() => {
      const element = document.getElementById(id);
      if (!element) return;
      element.setAttribute("aria-invalid", "true");
      element.addEventListener("input", () => element.removeAttribute("aria-invalid"), {
        once: true,
      });
      element.focus();
    }, 0);
  };

  const save = async () => {
    if (
      !(await ask({
        title: "Publish these words?",
        text: "Visitors see them at once.",
        yes: "Publish",
      }))
    )
      return;
    start(async () => {
      const sent = edits.current;
      const result = await savePage(page, doc);
      setMessage(result.problem ?? "");
      if (!result.problem) toast("Published. The page is live.");
      if (result.problem) mark(result.problem);
      if (result.saved && edits.current === sent) setDirty(false);
    });
  };
  const reset = async () => {
    if (
      !(await ask({
        title: "Reset this page?",
        text: "Every word and picture goes back to what it shipped with.",
        yes: "Reset page",
        stop: true,
      }))
    )
      return;
    start(async () => {
      const result = await resetPage(page);
      if (result.saved) window.location.reload();
      else setMessage(result.problem ?? "Could not reset.");
    });
  };

  const undo = async () => {
    if (
      !(await ask({
        title: "Undo the last publish?",
        text: "The page goes back to how it was before.",
        yes: "Undo last publish",
      }))
    )
      return;
    start(async () => {
      const result = await undoPublish(page);
      if (result.saved) window.location.reload();
      else setMessage(result.problem ?? "Could not undo.");
    });
  };

  function field(path: Path, value: Node, key: string, label: string): React.ReactNode {
    const id = `f-${path.join("-")}`;
    if (typeof value === "boolean") {
      return (
        <Tick
          key={id}
          id={id}
          checked={value}
          onChange={(e) => change(path, e.target.checked)}
          label={key === "show" ? "Show this section on the page" : label}
        />
      );
    }
    if (typeof value === "string") {
      if (IMAGE_KEY.test(key)) {
        return (
          <ImageField key={id} label={label} value={value} onChange={(v) => change(path, v)} />
        );
      }
      // Every text is a box that grows with its words and takes a new line on Enter. Only a link
      // address is a single line by nature, so it stays an input.
      const lines = ONE_LINE.has(key);
      const sized = path.join(".") in sizes ? path.join(".") : undefined;
      return (
        <div key={id} className="field">
          <label htmlFor={id}>{label}</label>
          {lines ? (
            <input
              id={id}
              maxLength={4000}
              value={value}
              onChange={(e) => change(path, e.target.value)}
            />
          ) : (
            <GrowBox
              id={id}
              value={value}
              long={LONG_KEYS.has(key) || value.length > 90 || value.includes("\n")}
              onChange={(v) => change(path, v)}
            />
          )}
          {sized && (
            <div className="size-pick">
              <label htmlFor={`${id}-size`}>Text size on the page</label>
              <select
                id={`${id}-size`}
                value={normalSize(sizes[sized])}
                onChange={(e) => change(["sizes", sized], e.target.value)}
              >
                {SIZE_CHOICES.map((c) => (
                  <option key={c} value={c}>
                    {c === "small" ? "Small" : c === "large" ? "Large" : "Normal"}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      );
    }
    if (Array.isArray(value)) {
      const sample = shapeAt(path) as Node[];
      const move = (from: number, to: number) => {
        if (to < 0 || to >= value.length) return;
        const next = [...value];
        next.splice(to, 0, next.splice(from, 1)[0]!);
        change(path, next);
      };
      const one = humanize(key).replace(/s$/, "");
      return (
        <div key={id} className="site-fields" role="group" aria-label={label}>
          <h3>{label}</h3>
          {value.map((item, i) => (
            <div key={i} className="site-item" role="group" aria-label={`${one} ${i + 1}`}>
              <header>
                <strong>
                  {one} {i + 1}
                </strong>
                <span className="acts">
                  <Btn small kind="quiet" onClick={() => move(i, i - 1)} disabled={i === 0}>
                    Move up
                    <span className="sr-only">
                      {" "}
                      {one} {i + 1}
                    </span>
                  </Btn>
                  <Btn
                    small
                    kind="quiet"
                    onClick={() => move(i, i + 1)}
                    disabled={i === value.length - 1}
                  >
                    Move down
                    <span className="sr-only">
                      {" "}
                      {one} {i + 1}
                    </span>
                  </Btn>
                  <Btn
                    small
                    kind="quiet"
                    onClick={() =>
                      change(
                        path,
                        value.filter((_, k) => k !== i),
                      )
                    }
                  >
                    Remove
                    <span className="sr-only">
                      {" "}
                      {one} {i + 1}
                    </span>
                  </Btn>
                </span>
              </header>
              {field([...path, i], item, key, `${one} ${i + 1}`)}
            </div>
          ))}
          <p>
            <Btn small onClick={() => change(path, [...value, blank(sample[0]!)])}>
              Add {one.toLowerCase()}
            </Btn>
          </p>
        </div>
      );
    }
    // An object: its own fields, in the order the page shows them. One inside a section is named,
    // so two "Label" boxes can be told apart.
    const named = path.length > 1 && typeof path.at(-1) === "string";
    return (
      <div
        key={id}
        className={named ? "site-group" : "site-fields"}
        role={named ? "group" : undefined}
        aria-label={named ? label : undefined}
      >
        {named && <h3>{label}</h3>}
        {Object.entries(value).map(([k, v]) => field([...path, k], v, k, humanize(k)))}
      </div>
    );
  }

  const top =
    typeof doc === "object" && !Array.isArray(doc)
      ? Object.entries(doc).filter(([k]) => k !== "sizes")
      : [];
  const shown = top.find(([k]) => k === part) ?? top[0];
  const was = typeof initial === "object" && !Array.isArray(initial) ? initial : {};
  return (
    <>
      <div className="site-ed">
        <nav aria-label="Sections">
          {top.map(([k, v]) => (
            <button
              type="button"
              key={k}
              aria-current={k === shown?.[0] ? "true" : undefined}
              onClick={() => setPart(k)}
            >
              {humanize(k)}
              {JSON.stringify(v) !== JSON.stringify((was as Record<string, Node>)[k]) &&
                " (changed)"}
            </button>
          ))}
        </nav>
        {shown && (
          <div>
            <h2>{humanize(shown[0])}</h2>
            <div className="site-fields">
              {typeof shown[1] === "object" && !Array.isArray(shown[1])
                ? Object.entries(shown[1]).map(([k2, v2]) =>
                    field([shown[0], k2], v2, k2, humanize(k2)),
                  )
                : field([shown[0]], shown[1], shown[0], humanize(shown[0]))}
            </div>
          </div>
        )}
      </div>
      <div className="site-save">
        <Btn kind="main" onClick={() => void save()} busy={busy}>
          {busy ? "Working…" : "Save and publish"}
        </Btn>
        <a href={viewHref} target="_blank" rel="noreferrer" className="btn btn-line">
          View the page
        </a>
        <Btn kind="quiet" onClick={() => void undo()} disabled={busy || dirty}>
          Undo last publish
        </Btn>
        <Btn kind="quiet" onClick={() => void reset()} disabled={busy}>
          Reset to shipped words
        </Btn>
        <span role="status" className="hint">
          {dirty && !message ? "Not saved yet" : ""}
        </span>
        <Fault>{message}</Fault>
      </div>
    </>
  );
}

function ImageField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const [problem, setProblem] = useState("");
  const [busy, start] = useTransition();
  const pid = useId();
  return (
    <div className="picture">
      <h3>{label}</h3>
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element -- a preview of an uploaded picture
        <img src={value} alt="" className="picture-preview" />
      ) : (
        <p className="hint">No picture. The page uses its own drawing.</p>
      )}
      <div className="field">
        <label htmlFor={`${pid}-pic`}>
          Choose a picture (PNG, JPEG, GIF or WebP, up to 1.5 MB)
        </label>
        <input
          id={`${pid}-pic`}
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp"
          disabled={busy}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (!file) return;
            const form = new FormData();
            form.set("file", file);
            setProblem("");
            start(async () => {
              const result = await uploadImage(form);
              if (result.src) onChange(result.src);
              else setProblem(result.problem ?? "The picture could not be uploaded.");
            });
          }}
        />
      </div>
      {value && (
        <Btn small kind="quiet" onClick={() => onChange("")}>
          Remove picture
        </Btn>
      )}
      <Fault>{problem}</Fault>
    </div>
  );
}

/** A text box that starts one or two rows high and grows as words are typed; the editor can also drag its corner (it re-fits at the next keystroke). */
function GrowBox({
  id,
  value,
  long,
  onChange,
}: {
  id: string;
  value: string;
  long: boolean;
  onChange: (value: string) => void;
}) {
  const box = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  return (
    <textarea
      ref={box}
      id={id}
      className="grow"
      rows={long ? 2 : 1}
      maxLength={4000}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
