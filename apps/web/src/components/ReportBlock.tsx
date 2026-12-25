"use client";

// How one block of the report looks on screen. The words are the engine's, shared with the PDF;
// only their shape is read here: a verdict becomes a tag, "Label: value" lines become a small
// table, and long paragraphs of sentences become lists.
import type { Block } from "@aag/engine";
import { useState } from "react";
import { provision } from "../lib/flow";
import { sourceLabel } from "../lib/source-label";
import { Cite, GuideView, TemplateCard } from "./report/Guide";
import { ANSWER_LABEL, ANSWER_MEANING } from "@aag/engine";

const VERDICT = "Applies|Does not apply|Can’t tell yet";
const VERDICT_FIRST = new RegExp(`^(${VERDICT}): (.*)$`);
const VERDICT_LAST = new RegExp(`^(.*): (${VERDICT})$`);
const META = /^(Tool|Page given|Role|Confidence|Who|By when|Rough effort|Because of): (.*)$/;
const ASKED = /^Your answer: (.*\?) (.*)$/;
const IF_ANSWER = /^If “(.*)” were “(.*)”$/;
const TASK = /^(\d+)\. (.*)$/;
const DATED_DUTY = /^(.*) — already applies$/;

const sentences = (text: string) => text.split(/(?<=\.) (?=[A-Z])/);
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

function Tag({ verdict }: { verdict: string }) {
  return (
    <span className="vtag" data-v={verdict.split(" ")[0]}>
      {verdict}
    </span>
  );
}

export function Sources({ ids, label = "Sources" }: { ids: readonly string[]; label?: string }) {
  return (
    <p className="source-chips">
      <span>{label}</span>
      {ids.map((id) => (
        <a key={id} href={provision(id)?.sourceUrl} target="_blank" rel="noreferrer">
          {sourceLabel(provision(id)?.title ?? id)}
          <small data-binding={provision(id)?.binding || undefined}>
            {provision(id)?.binding ? "binding" : "guidance"}
          </small>
        </a>
      ))}
    </p>
  );
}

const BANNED = "Possible banned practice: ";
/** Under the banned-practice question, the rule's own words are enough. */
const short = (title: string, under: string | undefined) =>
  under?.includes("banned practice") && title.startsWith(BANNED)
    ? capital(title.slice(BANNED.length))
    : title;

function Line({ line, under }: { line: string; under?: string }) {
  const dated = DATED_DUTY.exec(line);
  if (dated) {
    return (
      <p className="row">
        <span>{dated[1]}</span>
        <span className="vtag" data-v="Applies">
          Already applies
        </span>
      </p>
    );
  }
  const asked = ASKED.exec(line);
  if (asked) {
    return (
      <p className="row asked">
        <span>{asked[1]}</span>
        <span className="vtag">{asked[2]}</span>
      </p>
    );
  }
  const moved = VERDICT_FIRST.exec(line);
  if (moved) {
    return (
      <div className="moved">
        <span className="becomes">
          these would read <Tag verdict={moved[1]!} />
        </span>
        <ul>
          {moved[2]!
            .replace(/\.$/, "")
            .split("; ")
            .map((title) => (
              <li key={title}>{title}</li>
            ))}
        </ul>
      </div>
    );
  }
  const found = VERDICT_LAST.exec(line);
  if (found) {
    return (
      <p className="row">
        {/* A step named after its one rule is not said twice. */}
        <span>{found[1] === under ? "Result" : short(found[1]!, under)}</span>
        <Tag verdict={found[2]!} />
      </p>
    );
  }
  const meta = META.exec(line);
  if (meta) {
    return (
      <p className="meta">
        <span>{meta[1]}</span>
        <span>{meta[2]}</span>
      </p>
    );
  }
  return <p>{line}</p>;
}

/** A line of the small print: a named note, its sentences listed when there are several. */
function Note({ text }: { text: string }) {
  const [, label, rest] = /^([^:.]{3,40}): (.+)$/.exec(text) ?? [];
  if (!label || !rest) return <p>{text}</p>;
  const parts = sentences(rest).map(capital);
  return (
    <div className="note">
      <h4>{label}</h4>
      {parts.length > 2 ? (
        <ul>
          {parts.map((part) => (
            <li key={part}>{part}</li>
          ))}
        </ul>
      ) : (
        <p>{capital(rest)}</p>
      )}
    </div>
  );
}

function Letter({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const mail = `mailto:?subject=${encodeURIComponent("Questions about your tool and the EU AI Act")}&body=${encodeURIComponent(text)}`;
  return (
    <div className="letter">
      <pre className="copy">{text}</pre>
      <div className="letter-actions">
        <button
          type="button"
          className="secondary"
          onClick={() =>
            // Without clipboard access the text above can still be selected by hand.
            void navigator.clipboard?.writeText(text).then(
              () => setCopied(true),
              () => {},
            )
          }
        >
          {copied ? "Copied" : "Copy text"}
        </button>
        <a className="primary" href={mail}>
          Send by email
        </a>
      </div>
    </div>
  );
}

/** One thing to do: what it is about, each action on its own line, then who, when and how much. */
function Task({
  number,
  action,
  lines,
}: {
  number: string;
  action: string;
  lines: readonly string[];
}) {
  const facts = new Map(
    lines.flatMap((line) => {
      const meta = META.exec(line);
      return meta ? [[meta[1]!, meta[2]!] as const] : [];
    }),
  );
  const title = facts.get("Because of");
  const actions = action.split("; ").map((part) => capital(part.endsWith(".") ? part : `${part}.`));
  return (
    <div className="task">
      <span className="task-number">{number}</span>
      <div>
        <h3>{title ? capital(title) : action}</h3>
        {title &&
          (actions.length > 1 ? (
            <ul className="task-actions">
              {actions.map((part) => (
                <li key={part}>{part}</li>
              ))}
            </ul>
          ) : (
            <p className="task-one">{action}</p>
          ))}
        <dl className="task-facts">
          {["Who", "By when", "Rough effort"].map(
            (name) =>
              facts.has(name) && (
                <div key={name}>
                  <dt>{name === "Rough effort" ? "Effort" : name}</dt>
                  <dd>{facts.get(name)}</dd>
                </div>
              ),
          )}
        </dl>
        {lines
          .filter((line) => !META.test(line))
          .map((line) => (
            <Line key={line} line={line} />
          ))}
      </div>
    </div>
  );
}

export function ReportBlock({ block }: { block: Block }) {
  if (block.type === "text") return <Note text={block.text} />;
  if (block.type === "copy") return <Letter text={block.text} />;
  if (block.type === "guide") {
    return (
      <div className="entry-block">
        <h3>{block.title}</h3>
        <GuideView guide={block} templates={[]} open />
      </div>
    );
  }
  if (block.type === "template") return <TemplateCard template={block} />;
  if (block.type === "checklist") {
    // Read-only here: the answers are given on the To do screen, and show beside each question.
    return (
      <div className="entry-block">
        <h3>{block.title}</h3>
        <p>{block.intro}</p>
        <ul>
          {block.items.map((item) => (
            <li key={item.id}>
              {item.text} <Cite id={item.source} />
              <br />
              <b>
                {item.answer
                  ? `Your answer: ${ANSWER_LABEL[item.answer]} (${ANSWER_MEANING[item.answer]})`
                  : "Not answered"}
              </b>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (block.heading.startsWith("First: ")) {
    return (
      <div className="first-step">
        <h3>
          <small>Before anything else</small>
          {capital(block.heading.slice("First: ".length))}
        </h3>
        <ul>
          {block.lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
    );
  }
  const task = TASK.exec(block.heading);
  if (task) return <Task number={task[1]!} action={task[2]!} lines={block.lines} />;
  const headed = VERDICT_FIRST.exec(block.heading);
  const changed = IF_ANSWER.exec(block.heading);
  if (changed) {
    return (
      <div className="what-if">
        <h3>
          <small>If your answer to</small>
          {changed[1]}
          <small>were</small>
          <em>{changed[2]}</em>
        </h3>
        {block.lines.map((line, i) => (
          <Line key={i} line={line} />
        ))}
      </div>
    );
  }
  return (
    <div className="entry-block">
      <h3 className={headed ? "row" : undefined}>
        {headed ? (
          <>
            <span>{headed[2]}</span>
            <Tag verdict={headed[1]!} />
          </>
        ) : (
          block.heading
        )}
      </h3>
      {block.lines.map((line, i) => (
        <Line key={i} line={line} under={block.heading} />
      ))}
      {block.sources && <Sources ids={block.sources} />}
    </div>
  );
}
