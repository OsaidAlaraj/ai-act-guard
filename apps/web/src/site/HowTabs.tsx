"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "../components/keel/icons";
import { Tally } from "../components/keel/Tally";
import { VerdictMark } from "../components/keel/VerdictDisc";
import { LANES } from "../components/report/lanes";
import { Glow } from "../components/glow/Glow";
import type { StorySample } from "../server/home-samples";
import "../app/keel-report.css";

/**
 * How it works: one tab per step, beside a picture of that step. The tabs move on by themselves
 * while the section is on screen; the line under the open tab is the timer, so holding the
 * animation holds the timer. A visitor who asks for less motion gets no timer at all. Everything
 * pictured is invented sample data worked out by the engine (server/home-samples.ts).
 */
export function HowTabs({
  steps,
  sample,
  head,
}: {
  steps: readonly { title: string; text: string }[];
  sample: StorySample;
  head: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(0);
  const [seen, setSeen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => setSeen(entries.some((entry) => entry.isIntersecting)),
      { threshold: 0.35 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const pictures = [LinkPicture, ResultPicture, TasksPicture];

  return (
    <div
      ref={root}
      className="kh-tabs"
      data-running={seen && !paused && !held ? "true" : undefined}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div className="kh-tabs-list">
        {head}
        <ol>
          {steps.map((step, i) => (
            <li key={step.title} data-open={i === open ? "true" : undefined}>
              <h3>
                <button
                  type="button"
                  aria-expanded={i === open}
                  aria-controls={`how-panel-${i}`}
                  onClick={() => setOpen(i)}
                >
                  <span className="kh-tabs-n">0{i + 1}</span>
                  {step.title}
                </button>
              </h3>
              <p hidden={i !== open}>{step.text}</p>
              {i === open && (
                <span
                  className="kh-tabs-line"
                  aria-hidden="true"
                  onAnimationEnd={() => setOpen((at) => (at + 1) % steps.length)}
                />
              )}
            </li>
          ))}
        </ol>
        <button type="button" className="kh-pause" onClick={() => setPaused(!paused)}>
          {paused ? "Play the steps" : "Pause the steps"}
        </button>
      </div>

      <div className="kh-frame">
        <Glow />
        {steps.map((step, i) => {
          const Picture = pictures[i];
          return (
            <section
              key={step.title}
              id={`how-panel-${i}`}
              className="kh-panel"
              aria-label={step.title}
              data-open={i === open ? "true" : undefined}
            >
              <div className="kh-win">
                <p className="kh-win-bar">
                  <span className="kh-chip">Sample data · names invented</span>
                  <b>{sample.subject}</b>
                </p>
                <div className="kh-win-body">
                  {Picture ? <Picture sample={sample} /> : <p>{step.text}</p>}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}

function LinkPicture({ sample }: { sample: StorySample }) {
  return (
    <>
      <p className="kh-win-title">Paste a link to the tool.</p>
      <div className="kh-field">
        <Icon name="doc" />
        <span className="kh-field-text">
          {sample.link}
          <i className="kh-caret" aria-hidden="true" />
        </span>
      </div>
      <p className="kh-field-go">Check this tool</p>
      <p className="kh-muted">
        The page is read and answers are suggested, each with its quote.{" "}
        <b>You choose every answer yourself.</b>
      </p>
    </>
  );
}

function ResultPicture({ sample }: { sample: StorySample }) {
  const { evidence } = sample;
  const rule = sample.applies.find((r) => r.note) ?? sample.applies[0];
  return (
    <>
      <h4 className="kh-win-title">{sample.headline}</h4>
      <p className="kh-muted">
        {sample.scope} Indicative assessment, not legal advice. AI-generated.
      </p>
      <Tally verdicts={sample.verdicts} />
      {rule && (
        <div className="kh-rule" data-selected="true">
          <VerdictMark verdict="applies" />
          <div>
            <b>{rule.title}</b>
            <small>{rule.note}</small>
          </div>
        </div>
      )}
      <div className="kh-proof">
        <p className="kh-colhead">What the page says</p>
        <blockquote>
          <mark>“{evidence.quote}”</mark>
        </blockquote>
        <p className="kh-muted">
          {evidence.question} <b>{evidence.answer}</b>
        </p>
      </div>
      <div className="kh-proof">
        <p className="kh-colhead">
          What the rule says · {evidence.source.binding ? "Binding" : "Guidance"}
        </p>
        <p>{evidence.source.excerpt}</p>
        <p className="kh-muted">
          {evidence.source.label} · legal knowledge base {evidence.source.version}
        </p>
      </div>
    </>
  );
}

function TasksPicture({ sample }: { sample: StorySample }) {
  const lanes = LANES.map((lane) => ({
    lane,
    tasks: sample.tasks.filter((t) => t.lane === lane),
  })).filter((l) => l.tasks.length > 0);
  return (
    <>
      <h4 className="kh-win-title">To do: {sample.tasks.length} steps from the report.</h4>
      <p className="kh-muted">Indicative dates. A lawyer has to confirm some of them.</p>
      <div className="kh-board">
        {lanes.map(({ lane, tasks }) => (
          <div key={lane}>
            <h4 className="kh-colhead">{lane}</h4>
            <ol>
              {tasks.map((t) => (
                <li key={t.title} className="keel-task">
                  <small>{t.because}</small>
                  <b>{t.title}</b>
                  <span className="kh-muted">{t.who}</span>
                  <span className="keel-task-foot">
                    {t.due && <span>{t.due}</span>}
                    <span>Effort: {t.effort}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </>
  );
}
