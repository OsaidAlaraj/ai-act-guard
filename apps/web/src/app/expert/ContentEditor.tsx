"use client";

import { useRef, useState, useTransition } from "react";
import { fieldIdOf } from "./field-id";
import { resetPage, savePage, undoPublish, uploadImage } from "./admin-actions";
import { useLeaveWarning } from "./Unsaved";

type Node = string | boolean | Node[] | { [key: string]: Node };
type Path = readonly (string | number)[];

const IMAGE_KEY = /(image|logo)$/i;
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
  const [barOpen, setBarOpen] = useState(false);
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

  /** Takes the person to the field a refusal is about, and marks it until it is edited. */
  const mark = (problem: string) => {
    const id = fieldIdOf(problem);
    const element = id ? document.getElementById(id) : null;
    if (!element) return;
    element.closest("details")?.setAttribute("open", "");
    element.setAttribute("aria-invalid", "true");
    element.addEventListener("input", () => element.removeAttribute("aria-invalid"), {
      once: true,
    });
    element.focus();
  };

  const save = () => {
    if (!window.confirm("Publish these words? Visitors see them at once.")) return;
    start(async () => {
      const sent = edits.current;
      const result = await savePage(page, doc);
      setMessage(result.problem ?? "Saved. The page is live.");
      if (result.problem) mark(result.problem);
      if (result.saved && edits.current === sent) setDirty(false);
    });
  };
  const reset = () => {
    if (!window.confirm("Put every word and picture on this page back to what it shipped with?")) {
      return;
    }
    start(async () => {
      const result = await resetPage(page);
      if (result.saved) window.location.reload();
      else setMessage(result.problem ?? "Could not reset.");
    });
  };

  const undo = () => {
    if (!window.confirm("Put the page back to how it was before the last publish?")) return;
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
        <label key={id} className="check">
          <input type="checkbox" checked={value} onChange={(e) => change(path, e.target.checked)} />{" "}
          {key === "show" ? "Show this section on the page" : label}
        </label>
      );
    }
    if (typeof value === "string") {
      if (IMAGE_KEY.test(key)) {
        return (
          <ImageField key={id} label={label} value={value} onChange={(v) => change(path, v)} />
        );
      }
      const long = LONG_KEYS.has(key) || value.length > 90 || value.includes("\n");
      return (
        <label key={id} className="field" htmlFor={id}>
          {label}
          {long ? (
            <textarea
              id={id}
              rows={Math.min(
                12,
                Math.max(3, Math.ceil(value.length / 80) + value.split("\n").length - 1),
              )}
              maxLength={4000}
              value={value}
              onChange={(e) => change(path, e.target.value)}
            />
          ) : (
            <input
              id={id}
              maxLength={4000}
              value={value}
              onChange={(e) => change(path, e.target.value)}
            />
          )}
        </label>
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
        <fieldset key={id} className="list">
          <legend>{label}</legend>
          {value.map((item, i) => (
            <div key={i} className="item" role="group" aria-label={`${one} ${i + 1}`}>
              <div className="item-bar">
                <strong>
                  {one} {i + 1}
                </strong>
                <span>
                  <button
                    type="button"
                    className="quiet"
                    onClick={() => move(i, i - 1)}
                    disabled={i === 0}
                  >
                    Move up
                    <span className="sr-only">
                      {" "}
                      {one} {i + 1}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="quiet"
                    onClick={() => move(i, i + 1)}
                    disabled={i === value.length - 1}
                  >
                    Move down
                    <span className="sr-only">
                      {" "}
                      {one} {i + 1}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="quiet"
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
                  </button>
                </span>
              </div>
              {field([...path, i], item, key, `${one} ${i + 1}`)}
            </div>
          ))}
          <button
            type="button"
            className="secondary"
            onClick={() => change(path, [...value, blank(sample[0]!)])}
          >
            Add {one.toLowerCase()}
          </button>
        </fieldset>
      );
    }
    // An object: its own fields, in the order the page shows them. One inside a section is named,
    // so two "Label" boxes can be told apart.
    const named = path.length > 1 && typeof path.at(-1) === "string";
    return (
      <div
        key={id}
        className="group"
        role={named ? "group" : undefined}
        aria-label={named ? label : undefined}
      >
        {named && <p className="group-title">{label}</p>}
        {Object.entries(value).map(([k, v]) => field([...path, k], v, k, humanize(k)))}
      </div>
    );
  }

  const top = typeof doc === "object" && !Array.isArray(doc) ? Object.entries(doc) : [];
  return (
    <div className="editor">
      {top.map(([k, v]) => (
        <details key={k} className="card editor-section" open={k === "hero" || k === "title"}>
          <summary>
            <h2>{humanize(k)}</h2>
          </summary>
          {typeof v === "object" && !Array.isArray(v)
            ? Object.entries(v).map(([k2, v2]) => field([k, k2], v2, k2, humanize(k2)))
            : field([k], v, k, humanize(k))}
        </details>
      ))}
      <div className="editor-bar" data-open={barOpen || undefined}>
        {/* Phones only: the actions float as one button until asked for. */}
        <button
          type="button"
          className="bar-toggle"
          aria-expanded={barOpen}
          onClick={() => setBarOpen(!barOpen)}
        >
          {barOpen ? "Close" : dirty ? "Publish · not saved" : "Publish"}
        </button>
        <button type="button" className="primary" onClick={save} disabled={busy}>
          {busy ? "Working…" : "Save and publish"}
        </button>
        <a href={viewHref} target="_blank" rel="noreferrer" className="secondary">
          View the page
        </a>
        <button type="button" className="quiet" onClick={undo} disabled={busy || dirty}>
          Undo last publish
        </button>
        <button type="button" className="quiet" onClick={reset} disabled={busy}>
          Reset to shipped words
        </button>
        <span role="status" className={message.startsWith("Saved") ? "muted" : "error"}>
          {message}
        </span>
        {dirty && !message && <span className="muted">Not saved yet</span>}
      </div>
    </div>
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
  return (
    <div className="picture">
      <p className="label">{label}</p>
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element -- a preview of an uploaded picture
        <img src={value} alt="" className="picture-preview" />
      ) : (
        <p className="muted small">No picture. The page uses its own drawing.</p>
      )}
      <label className="field">
        Choose a picture (PNG, JPEG, GIF or WebP, up to 1.5 MB)
        <input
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
      </label>
      {value && (
        <button type="button" className="quiet" onClick={() => onChange("")}>
          Remove picture
        </button>
      )}
      {problem && (
        <p className="error" role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}
