"use client";
// The website editor: pick a section, change its words and pictures, publish. Publishing asks first,
// and a refused word marks its field and takes the person to it.

import { useRef, useState, useTransition, type ReactNode } from "react";
import { Btn, Fault, Field, Tick, ask } from "../../brightline/ui";
import { toast } from "../../brightline/ui";
import { resetPage, savePage, undoPublish, uploadImage } from "./admin-actions";
import { fieldIdOf } from "./field-id";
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
  canUndo,
}: {
  page: string;
  initial: Node;
  shape: Node;
  viewHref: string;
  /** Whether a publish before the last one can be brought back. */
  canUndo?: boolean;
}) {
  const [doc, setDoc] = useState<Node>(initial);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, start] = useTransition();
  const edits = useRef(0);
  const top = typeof doc === "object" && !Array.isArray(doc) ? Object.keys(doc) : [];
  const [part, setPart] = useState(top.includes("hero") ? "hero" : (top[0] ?? ""));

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
    if (!id) return;
    const section = id.split("-")[1];
    if (section && top.includes(section)) setPart(section);
    // The section must be on screen before its field can be found.
    setTimeout(() => {
      const element = document.getElementById(id);
      if (!element) return;
      element.setAttribute("aria-invalid", "true");
      element.addEventListener("input", () => element.removeAttribute("aria-invalid"), {
        once: true,
      });
      element.focus();
    }, 30);
  };

  const save = async () => {
    if (
      !(await ask({
        title: "Publish these words?",
        text: "Visitors see them at once.",
        yes: "Publish",
      }))
    ) {
      return;
    }
    start(async () => {
      const sent = edits.current;
      const result = await savePage(page, doc);
      setMessage(result.problem ?? "Saved. The page is live.");
      if (result.problem) mark(result.problem);
      else toast("Published. The page is live.");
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
    ) {
      return;
    }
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
    ) {
      return;
    }
    start(async () => {
      const result = await undoPublish(page);
      if (result.saved) window.location.reload();
      else setMessage(result.problem ?? "Could not undo.");
    });
  };

  function field(path: Path, value: Node, key: string, label: string): ReactNode {
    const id = `f-${path.join("-")}`;
    if (typeof value === "boolean") {
      return (
        <Tick
          key={id}
          checked={value}
          onChange={(e) => change(path, e.currentTarget.checked)}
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
      const long = LONG_KEYS.has(key) || value.length > 90 || value.includes("\n");
      return (
        <Field
          key={id}
          id={id}
          as={long ? "textarea" : "input"}
          label={label}
          maxLength={4000}
          value={value}
          {...(long
            ? {
                rows: Math.min(
                  12,
                  Math.max(3, Math.ceil(value.length / 80) + value.split("\n").length - 1),
                ),
              }
            : {})}
          onChange={(e: { currentTarget: { value: string } }) =>
            change(path, e.currentTarget.value)
          }
        />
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
      const one = humanize(key).replace(/ies$/, "y").replace(/s$/, "");
      return (
        <div key={id} className="site-fields" role="group" aria-label={label}>
          <h3>{label}</h3>
          {value.map((item, i) => (
            <div key={i} className="site-item" role="group" aria-label={`${one} ${i + 1}`}>
              <header>
                <b>
                  {one} {i + 1}
                </b>
                <span className="acts">
                  <Btn small kind="quiet" disabled={i === 0} onClick={() => move(i, i - 1)}>
                    Move up
                    <span className="sr">
                      {" "}
                      {one} {i + 1}
                    </span>
                  </Btn>
                  <Btn
                    small
                    kind="quiet"
                    disabled={i === value.length - 1}
                    onClick={() => move(i, i + 1)}
                  >
                    Move down
                    <span className="sr">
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
                    <span className="sr">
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

  const current =
    typeof doc === "object" && !Array.isArray(doc)
      ? (doc as Record<string, Node>)[part]
      : undefined;
  const changed = (k: string) =>
    JSON.stringify((doc as Record<string, Node>)[k]) !==
    JSON.stringify((initial as Record<string, Node>)[k]);
  return (
    <div className="site-ed">
      <nav aria-label="Sections">
        {top.map((k) => (
          <button
            type="button"
            key={k}
            aria-current={k === part ? "true" : undefined}
            onClick={() => setPart(k)}
          >
            {humanize(k)}
            {dirty && changed(k) && " (changed)"}
          </button>
        ))}
      </nav>
      <div>
        <h2>{humanize(part)}</h2>
        <div className="site-fields">
          {current !== undefined &&
            (typeof current === "object" && !Array.isArray(current)
              ? Object.entries(current).map(([k, v]) => field([part, k], v, k, humanize(k)))
              : field([part], current, part, humanize(part)))}
        </div>
        <div className="site-save">
          <Btn kind="main" busy={busy} onClick={() => void save()}>
            Publish
          </Btn>
          <a className="btn btn-line" href={viewHref} target="_blank" rel="noreferrer">
            View the page
          </a>
          <Btn
            kind="quiet"
            disabled={busy || dirty || canUndo === false}
            onClick={() => void undo()}
          >
            Undo last publish
          </Btn>
          <Btn kind="quiet" disabled={busy} onClick={() => void reset()}>
            Reset page
          </Btn>
          <p role="status" className={message && !message.startsWith("Saved") ? "fault" : "hint"}>
            {message || (dirty ? "Not published yet" : "")}
          </p>
        </div>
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
    <div className="pic">
      {value ? (
        // eslint-disable-next-line @next/next/no-img-element -- a preview of an uploaded picture
        <img src={value} alt="" className="picture-preview" />
      ) : (
        <p className="hint">No picture. The page uses its own drawing.</p>
      )}
      <Field
        label={`${label}: choose a picture`}
        hint="PNG, JPEG, GIF or WebP, up to 1.5 MB"
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp"
        disabled={busy}
        onChange={(event: { currentTarget: HTMLInputElement }) => {
          const file = event.currentTarget.files?.[0];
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
      {value && (
        <Btn small onClick={() => onChange("")}>
          Remove picture
        </Btn>
      )}
      <Fault>{problem}</Fault>
    </div>
  );
}
