"use client";

// How to do a to-do, the templates that go with it, and the vendor checklist. The words come
// from the engine (fixed text from the knowledge base, never a model); only their shape is here.
import {
  ANSWER_LABEL,
  CHECKLIST_ANSWERS,
  type ChecklistAnswer,
  type ChecklistAnswerMap,
  type GuideLine,
} from "@aag/engine";
import { useState } from "react";
import { provision } from "../../lib/flow";
import { sourceLabel } from "../../lib/source-label";
import { Button } from "../keel/Button";
import type { ChecklistBlock, GuideBlock, TemplateBlock } from "./model";

/** The provision a line rests on, named by its number and linked to its text. */
export function Cite({ id }: { id: string }) {
  const found = provision(id);
  const label = sourceLabel(found?.title ?? id);
  return found ? (
    <a className="keel-cite" href={found.sourceUrl} target="_blank" rel="noreferrer">
      {label}
    </a>
  ) : (
    <span className="keel-cite">{label}</span>
  );
}

function Lines({ lines, ordered }: { lines: readonly GuideLine[]; ordered?: boolean }) {
  const List = ordered ? "ol" : "ul";
  return (
    <List>
      {lines.map((line, i) => (
        <li key={i}>
          {line.text} <Cite id={line.source} />
        </li>
      ))}
    </List>
  );
}

/** Copies `text`; without clipboard access the text beside it can still be selected by hand. */
export function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
      // Back to idle, so a second copy is announced again.
      setTimeout(() => setState("idle"), 2_000);
    } catch {
      setState("failed");
    }
  }
  return (
    <>
      <Button variant="secondary" onClick={() => void copy()}>
        {state === "copied" ? "Copied" : "Copy text"}
        <span className="sr-only"> of {label}</span>
      </Button>
      <span className="sr-only" role="status">
        {state === "copied" ? `${label} copied` : ""}
      </span>
      {state === "failed" && (
        <span className="keel-muted" role="alert">
          Could not copy. Select the text above and copy it by hand.
        </span>
      )}
    </>
  );
}

export function TemplateCard({ template }: { template: TemplateBlock }) {
  return (
    <div className="keel-template">
      <h5>{template.title}</h5>
      <p className="keel-muted">{template.use}</p>
      <pre className="keel-copy" tabIndex={0} aria-label={`Text of ${template.title}`}>
        {template.text}
      </pre>
      <div className="keel-template-foot">
        <CopyButton text={template.text} label={template.title} />
        <span className="keel-sources">
          {template.sources.map((id) => (
            <Cite key={id} id={id} />
          ))}
        </span>
      </div>
    </div>
  );
}

/** "How to do this" under a to-do: steps, what to prepare, who, what to ask the vendor, templates. */
export function GuideView({
  guide,
  templates,
  open,
}: {
  guide: GuideBlock;
  templates: readonly TemplateBlock[];
  open?: boolean;
}) {
  return (
    <details className="keel-guide" open={open}>
      <summary>
        How to do this
        <small className="keel-size">{guide.sizeLabel}</small>
      </summary>
      <div className="keel-guide-body">
        <p className="keel-muted">Who: {guide.owner}</p>
        <h4>Steps</h4>
        <Lines lines={guide.steps} ordered />
        <h4>What to prepare</h4>
        <Lines lines={guide.prepare} />
        <h4>What to ask your vendor</h4>
        {guide.askVendor.length > 0 ? (
          <Lines lines={guide.askVendor} />
        ) : (
          <p className="keel-muted">{guide.noVendorAsk}</p>
        )}
        {templates.length > 0 && (
          <>
            <h4>Templates</h4>
            {templates.map((t) => (
              <TemplateCard key={t.id} template={t} />
            ))}
          </>
        )}
      </div>
    </details>
  );
}

function Item({
  item,
  answer,
  onAnswer,
}: {
  item: ChecklistBlock["items"][number];
  answer: ChecklistAnswer | undefined;
  onAnswer: (id: string, value: ChecklistAnswer | undefined) => void;
}) {
  return (
    <fieldset className="keel-check-item">
      <legend>
        {item.text} <Cite id={item.source} />
      </legend>
      <div className="keel-check-options">
        {CHECKLIST_ANSWERS.map((value) => (
          <label key={value}>
            <input
              type="radio"
              name={item.id}
              value={value}
              checked={answer === value}
              onChange={() => onAnswer(item.id, value)}
            />
            <span>{ANSWER_LABEL[value]}</span>
          </label>
        ))}
      </div>
      {answer && (
        <Button variant="secondary" onClick={() => onAnswer(item.id, undefined)}>
          Clear answer
          <span className="sr-only">: {item.text}</span>
        </Button>
      )}
    </fieldset>
  );
}

/** The vendor checklist: the customer's own answer per question, saved as it is given. No totals. */
export function ChecklistView({
  notes,
  lists,
  answers,
  onAnswer,
  unsaved = false,
}: {
  notes: readonly string[];
  lists: readonly ChecklistBlock[];
  answers: ChecklistAnswerMap;
  onAnswer: (id: string, value: ChecklistAnswer | undefined) => void;
  /** The last save failed: say so, so a reload is not a surprise. */
  unsaved?: boolean;
}) {
  if (lists.length === 0) {
    return <p className="keel-muted">No vendor questions come up on these answers.</p>;
  }
  return (
    <div className="keel-checklist">
      <p className="keel-muted" role="status">
        {unsaved
          ? "Your latest answer could not be saved in this browser. It stays until you reload this page, then it is lost."
          : ""}
      </p>
      {notes.map((n) => (
        <p key={n} className="keel-muted">
          {n}
        </p>
      ))}
      {lists.map((block) => (
        <section key={block.ruleId} aria-labelledby={`check-${block.ruleId}`}>
          <h3 id={`check-${block.ruleId}`}>{block.title}</h3>
          <p className="keel-muted">{block.intro}</p>
          {block.items.map((item) => (
            <Item key={item.id} item={item} answer={answers[item.id]} onAnswer={onAnswer} />
          ))}
        </section>
      ))}
    </div>
  );
}
