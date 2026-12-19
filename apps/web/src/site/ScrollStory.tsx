"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "../components/keel/icons";
import { Tally } from "../components/keel/Tally";
import { VerdictMark } from "../components/keel/VerdictDisc";
import { LANES } from "../components/report/lanes";
import type { StorySample } from "../server/home-samples";
import "../app/keel-report.css";

/**
 * The scroll story: three scenes in one glass window, driven by scroll position.
 *
 * The page is complete without any of the motion. Every scene is real text in the document and
 * shows its FINAL state by default; the motion is added on top only for a visitor on a wide, tall
 * screen who has not asked for less motion. Everything shown is invented sample data, worked out by
 * the engine (server/home-samples.ts), so it shows only what a real report shows.
 */

const CAPTIONS = ["Paste a link", "See which rules apply, and why", "Get your to-do list"];

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const smooth = (x: number) => {
  const t = clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};
const seen = (p: number, a: number, b: number) => smooth((p - a) / (b - a));

/** The scene is visible between `a` and `b`, fading over a short stretch at each edge. */
function sceneState(p: number, a: number, b: number, first = false) {
  const f = 0.03;
  const inn = first ? 1 : smooth((p - a) / f);
  const out = smooth((p - b) / f);
  return { v: inn * (1 - out), dy: (1 - inn) * 16 - out * 16 };
}

export function ScrollStory({ sample }: { sample: StorySample }) {
  const root = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);

  // Motion is an enhancement: only wide, tall screens that allow it. Everything else keeps the
  // stacked, finished scenes.
  useEffect(() => {
    const query = matchMedia(
      "(min-width: 1000px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)",
    );
    const apply = () => setLive(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  // The scroll engine. Reversible: every value is computed from the scroll position alone.
  useEffect(() => {
    const el = root.current;
    if (!live || !el) return;
    const q = <T extends HTMLElement>(sel: string) => el.querySelector<T>(sel)!;
    const qa = (sel: string) => Array.from(el.querySelectorAll<HTMLElement>(sel));
    const scenes = qa("[data-kh=scene]");
    const typed = q("[data-kh=typed]");
    const stat = q("[data-kh=stat]");
    const discs = qa(".keel-tally-discs .keel-disc");
    const counts = qa(".keel-tally-counts b");
    const countsDone = counts.map((c) => c.textContent ?? "");
    const mark = q("[data-kh=mark]");
    const cards = qa("[data-kh=card]");
    const capN = q("[data-kh=capn]");
    const capT = q("[data-kh=capt]");
    const url = typed.textContent ?? "";

    const update = () => {
      const rect = el.getBoundingClientRect();
      const span = el.offsetHeight - innerHeight;
      const p = clamp(-rect.top / Math.max(span, 1), 0, 1);

      [sceneState(p, 0, 0.3, true), sceneState(p, 0.3, 0.72), sceneState(p, 0.72, 1.01)].forEach(
        (s, i) => {
          const node = scenes[i]!;
          node.style.opacity = String(s.v);
          node.style.transform = `translateY(${s.dy}px)`;
          node.style.pointerEvents = s.v > 0.5 ? "auto" : "none";
        },
      );
      const idx = p < 0.3 ? 0 : p < 0.72 ? 1 : 2;
      capN.textContent = `0${idx + 1}`;
      capT.textContent = CAPTIONS[idx]!;

      typed.textContent = url.slice(0, Math.round(seen(p, 0.03, 0.18) * url.length));
      const st = seen(p, 0.19, 0.26);
      stat.style.opacity = String(st);
      stat.style.transform = `translateY(${(1 - st) * 10}px)`;

      discs.forEach((d, i) => {
        const v = seen(p, 0.32 + i * 0.002, 0.35 + i * 0.002);
        d.style.opacity = String(v);
        d.style.transform = `scale(${0.5 + 0.5 * v})`;
      });
      const counted = seen(p, 0.32, 0.42);
      counts.forEach(
        (c, i) => (c.textContent = String(Math.round(counted * Number(countsDone[i])))),
      );
      mark.style.setProperty("--w", `${seen(p, 0.48, 0.6) * 100}%`);

      cards.forEach((c, i) => {
        const v = seen(p, 0.74 + i * 0.025, 0.82 + i * 0.025);
        c.style.opacity = String(v);
        c.style.transform = `translateY(${(1 - v) * 40}px)`;
      });
    };

    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      // Back to the finished scenes: drop every inline value and restore the words.
      el.querySelectorAll<HTMLElement>("[style]").forEach((n) => n.removeAttribute("style"));
      typed.textContent = url;
      counts.forEach((c, i) => (c.textContent = countsDone[i] ?? ""));
    };
  }, [live]);

  const { evidence } = sample;
  const lanes = LANES.map((lane) => ({
    lane,
    tasks: sample.tasks.filter((t) => t.lane === lane),
  })).filter((l) => l.tasks.length > 0);

  return (
    <div ref={root} className="kh-story" data-live={live ? "true" : undefined}>
      <div className="kh-stage">
        <p className="kh-cap" aria-hidden="true">
          <span>
            <b data-kh="capn">01</b>
            <span data-kh="capt">{CAPTIONS[0]}</span>
          </span>
        </p>
        <div className="keel-window kh-window">
          <div className="kh-rail" aria-hidden="true">
            <span className="keel-mark" />
            {(["home", "doc"] as const).map((name) => (
              <span key={name} className="kh-rail-i" data-on={name === "doc" ? "true" : undefined}>
                <Icon name={name} />
              </span>
            ))}
          </div>
          <div className="keel-main kh-main">
            <div className="keel-bar">
              <span className="kh-chip">Sample data · names invented</span>
              <span>Keel ›</span>
              <b>{sample.subject}</b>
            </div>
            <div className="kh-scenes">
              <section className="kh-scene" data-kh="scene" aria-labelledby="story-1">
                <h3 id="story-1" className="kh-h3">
                  Paste a link to the tool.
                </h3>
                <div className="kh-field">
                  <Icon name="doc" />
                  <span className="kh-field-text">
                    <span data-kh="typed">{sample.link}</span>
                    <i className="kh-caret" aria-hidden="true" />
                  </span>
                  <span className="keel-btn keel-btn--primary">Check this tool</span>
                </div>
                <p className="kh-stat" data-kh="stat">
                  <Icon name="doc" />
                  <span>
                    The page is read and answers are suggested, each with its quote.{" "}
                    <b>You choose every answer yourself.</b>
                  </span>
                </p>
              </section>

              <section className="kh-scene" data-kh="scene" aria-labelledby="story-2">
                <div className="kh-scene-head">
                  <div>
                    <h3 id="story-2" className="kh-h3">
                      {sample.headline}
                    </h3>
                    <p className="kh-muted">{sample.scope}</p>
                    <p className="kh-muted">
                      Indicative assessment, not legal advice. AI-generated.
                    </p>
                  </div>
                  <Tally verdicts={sample.verdicts} />
                </div>
                <div className="kh-cols">
                  <div>
                    <h4 className="kh-colhead">Applies ({sample.applies.length})</h4>
                    <ul className="kh-rules">
                      {sample.applies.map((rule) => (
                        <li
                          key={rule.title}
                          className="kh-rule"
                          data-selected={rule.note ? "true" : undefined}
                        >
                          <VerdictMark verdict="applies" />
                          <div>
                            <b>{rule.title}</b>
                            {rule.note && <small>{rule.note}</small>}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="kh-evidence">
                    <h4 className="kh-colhead">Evidence: {evidence.title}</h4>
                    <div className="keel-two">
                      <div className="keel-page">
                        <h5 className="keel-label">What the page says</h5>
                        <blockquote>
                          <mark data-kh="mark">“{evidence.quote}”</mark>
                        </blockquote>
                        <p className="keel-muted">
                          {evidence.question} <b>{evidence.answer}</b>
                        </p>
                      </div>
                      <span className="keel-pivot" aria-hidden="true" />
                      <div className="keel-law">
                        <h5 className="keel-label">
                          What the rule says
                          <span
                            className="keel-chip"
                            data-binding={evidence.source.binding || undefined}
                          >
                            {evidence.source.binding ? "BINDING" : "GUIDANCE"}
                          </span>
                        </h5>
                        <p>{evidence.source.excerpt}</p>
                        <p className="keel-muted">
                          {evidence.source.label} · legal knowledge base {evidence.source.version}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              <section className="kh-scene" data-kh="scene" aria-labelledby="story-3">
                <h3 id="story-3" className="kh-h3">
                  To do: {sample.tasks.length} steps from the report.
                </h3>
                <div className="keel-board kh-board">
                  {lanes.map(({ lane, tasks }) => (
                    <div key={lane}>
                      <h4 className="kh-colhead">{lane}</h4>
                      <ol>
                        {tasks.map((t) => (
                          <li key={t.title} className="keel-task" data-kh="card">
                            <small>{t.because}</small>
                            <b>{t.title}</b>
                            <span className="keel-muted">{t.who}</span>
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
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
