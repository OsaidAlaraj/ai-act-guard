"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { StepVerdict } from "@aag/engine";
import { Icon } from "../components/keel/icons";
import { Tally } from "../components/keel/Tally";
import { VerdictMark } from "../components/keel/VerdictDisc";
import { VERDICT_WORD } from "../components/keel/verdict";

/**
 * The scroll story: three scenes in one glass window, driven by scroll position.
 *
 * The page is complete without any of the motion. Every scene is real text in the document and
 * shows its FINAL state by default; the motion is added on top only for a visitor on a wide, tall
 * screen who has not asked for less motion. Everything shown is invented sample data, and every
 * rule wording below is taken from the legal knowledge base (AIA-AnnexIII-4, AIA-Art26 (1), (2),
 * (6), (11)).
 */

const URL_TEXT = "https://screenwise.example";
const STORY_VERDICTS: readonly StepVerdict[] = [
  ...Array<StepVerdict>(3).fill("applies"),
  ...Array<StepVerdict>(2).fill("cannot-tell"),
  ...Array<StepVerdict>(9).fill("does-not-apply"),
];

const CAPTIONS = ["Paste a link", "See which rules apply, and why", "Hand the tasks to your team"];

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

function Calendar() {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path
        d="M3 6.5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2V15a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M3 8.5h14 M7 3v3 M13 3v3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

const Word = ({ verdict }: { verdict: StepVerdict }) => (
  <span className="kh-vword" data-verdict={verdict}>
    {VERDICT_WORD[verdict]}
  </span>
);

interface Card {
  readonly rule: string;
  readonly title: string;
  readonly due: string;
  readonly who: "HP" | "HR" | "IT";
  readonly verdict: StepVerdict;
  readonly drag?: true;
}

const COLUMNS: readonly { readonly name: string; readonly cards: readonly Card[] }[] = [
  {
    name: "To do",
    cards: [
      {
        rule: "Art. 26(2) · Human oversight",
        title: "Name one person with the training and authority to oversee each ranking",
        due: "This month",
        who: "HP",
        verdict: "cannot-tell",
      },
      {
        rule: "Art. 26(11) · Telling candidates",
        title: "Tell candidates that an AI system is used in decisions about them",
        due: "Next round",
        who: "HR",
        verdict: "cannot-tell",
      },
    ],
  },
  {
    name: "In progress",
    cards: [
      {
        rule: "Art. 26(1) · Instructions for use",
        title: "Ask the vendor for the instructions for use",
        due: "Before next round",
        who: "HR",
        verdict: "applies",
        drag: true,
      },
    ],
  },
  {
    name: "Done",
    cards: [
      {
        rule: "Art. 26(6) · Logs",
        title: "Keep the tool’s logs for at least six months",
        due: "2 days ago",
        who: "IT",
        verdict: "applies",
      },
    ],
  },
];

interface Link {
  readonly d: string;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

export function ScrollStory() {
  const root = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [link, setLink] = useState<Link | null>(null);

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

  // The connector runs from the open rule to the first quote. It exists only when the two
  // columns sit side by side; below that the source line under the quote says the same in words.
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      const cols = el.querySelector<HTMLElement>("[data-kh=cols]");
      const rule = el.querySelector<HTMLElement>("[data-kh=rule]");
      const quote = el.querySelector<HTMLElement>("[data-kh=quote]");
      const page = el.querySelector<HTMLElement>("[data-kh=page]");
      if (!cols || !rule || !quote || !page) return;
      const c = cols.getBoundingClientRect();
      const a = rule.getBoundingClientRect();
      const b = quote.getBoundingClientRect();
      const pg = page.getBoundingClientRect();
      if (pg.left - a.right < 24 || c.width === 0) return setLink(null);
      const x1 = a.right - c.left;
      const y1 = a.top + a.height / 2 - c.top;
      const x2 = b.left - c.left - 6;
      const y2 = b.top + b.height / 2 - c.top;
      const xm = (a.right + pg.left) / 2 - c.left;
      setLink({ d: `M${x1} ${y1} H${xm} V${y2} H${x2}`, x1, y1, x2, y2 });
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    void document.fonts?.ready.then(measure);
    return () => watch.disconnect();
  }, [live]);

  // The scroll engine. Reversible: every value is computed from the scroll position alone.
  useEffect(() => {
    const el = root.current;
    if (!live || !el) return;
    const q = <T extends HTMLElement | SVGElement>(sel: string) => el.querySelector<T>(sel);
    const qa = (sel: string) => Array.from(el.querySelectorAll<HTMLElement>(sel));
    const track = el;
    const scenes = qa("[data-kh=scene]");
    const typed = q<HTMLElement>("[data-kh=typed]")!;
    const stat = q<HTMLElement>("[data-kh=stat]")!;
    const big = q<HTMLElement>("[data-kh=big]")!;
    const discs = qa(".keel-tally-discs .keel-disc");
    const counts = qa(".keel-tally-counts b");
    const countsDone = counts.map((c) => c.textContent ?? "");
    const marks = qa("[data-kh=mark]");
    const cards = qa("[data-kh=card]");
    const wire = q<SVGElement>("[data-kh=wire]");
    const dots = qa("[data-kh=dot]");
    const capN = q<HTMLElement>("[data-kh=capn]")!;
    const capT = q<HTMLElement>("[data-kh=capt]")!;
    const bigDone = big.textContent ?? "";

    const update = () => {
      const rect = track.getBoundingClientRect();
      const span = track.offsetHeight - innerHeight;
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

      typed.textContent = URL_TEXT.slice(0, Math.round(seen(p, 0.03, 0.18) * URL_TEXT.length));
      const st = seen(p, 0.19, 0.26);
      stat.style.opacity = String(st);
      stat.style.transform = `translateY(${(1 - st) * 10}px)`;

      discs.forEach((d, i) => {
        const v = seen(p, 0.32 + i * 0.005, 0.35 + i * 0.005);
        d.style.opacity = String(v);
        d.style.transform = `scale(${0.5 + 0.5 * v})`;
      });
      const applies = clamp(Math.round(seen(p, 0.32, 0.38) * 3), 0, 3);
      counts[0]!.textContent = String(applies);
      counts[1]!.textContent = String(Math.round(seen(p, 0.33, 0.38) * 2));
      counts[2]!.textContent = String(Math.round(seen(p, 0.34, 0.4) * 9));
      big.textContent = String(applies);

      wire?.style.setProperty("--kh-draw", String(1 - seen(p, 0.44, 0.54)));
      dots[0]?.style.setProperty("opacity", String(seen(p, 0.43, 0.45)));
      dots[1]?.style.setProperty("opacity", String(seen(p, 0.53, 0.55)));
      marks[0]?.style.setProperty("--w", `${seen(p, 0.54, 0.6) * 100}%`);
      marks[1]?.style.setProperty("--w", `${seen(p, 0.59, 0.65) * 100}%`);

      cards.forEach((c, i) => {
        const v = seen(p, 0.74 + i * 0.035, 0.82 + i * 0.035);
        c.style.opacity = String(v);
        const dy = (1 - v) * 40;
        if (c.dataset.drag) {
          const m = seen(p, 0.9, 0.98);
          c.style.transform = `translate(${(1 - m) * -120}px, ${dy}px) rotate(${2 * (1 - m)}deg)`;
        } else c.style.transform = `translateY(${dy}px)`;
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
      typed.textContent = URL_TEXT;
      big.textContent = bigDone;
      counts.forEach((c, i) => (c.textContent = countsDone[i] ?? ""));
    };
  }, [live]);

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
            {(["home", "doc", "list", "users"] as const).map((name) => (
              <span key={name} className="kh-rail-i" data-on={name === "doc" ? "true" : undefined}>
                <Icon name={name} />
              </span>
            ))}
          </div>
          <div className="keel-main kh-main">
            <div className="keel-bar">
              <span className="kh-chip">Sample data · names invented</span>
              <span>Assessments ›</span>
              <b>ScreenWise at Fjord Talent GmbH</b>
            </div>
            <div className="kh-scenes">
              <section className="kh-scene" data-kh="scene" aria-labelledby="story-1">
                <h3 id="story-1" className="kh-h3">
                  Paste a link to the tool.
                </h3>
                <div className="kh-field">
                  <Icon name="doc" />
                  <span className="kh-field-text">
                    <span data-kh="typed">{URL_TEXT}</span>
                    <i className="kh-caret" aria-hidden="true" />
                  </span>
                  <span className="keel-btn keel-btn--primary">Check this tool</span>
                </div>
                <p className="kh-stat" data-kh="stat">
                  <VerdictMark verdict="applies" size="sm" />
                  <span>
                    Read 4 pages · <b>3 rules apply</b>, <b>2 need one answer</b> from you
                  </span>
                </p>
              </section>

              <section className="kh-scene" data-kh="scene" aria-labelledby="story-2">
                <div className="kh-scene-head">
                  <div>
                    <h3 id="story-2" className="kh-h3">
                      <span data-kh="big">3</span> of 14 rules apply to ScreenWise.
                    </h3>
                    <p className="kh-muted">Indicative assessment, not legal advice.</p>
                  </div>
                  <Tally verdicts={STORY_VERDICTS} />
                </div>
                <div className="kh-cols" data-kh="cols">
                  <div>
                    <h4 className="kh-colhead">Rules that need you</h4>
                    <ul className="kh-rules">
                      <li className="kh-rule" data-selected="true" data-kh="rule">
                        <VerdictMark verdict="applies" />
                        <div>
                          <b>Employment is a high-risk area</b>
                          <small>Annex III, point 4</small>
                          <p>ScreenWise ranks applicants and hides the lower half.</p>
                        </div>
                        <Word verdict="applies" />
                      </li>
                      <li className="kh-rule">
                        <VerdictMark verdict="cannot-tell" />
                        <div>
                          <b>Human oversight by trained people</b>
                          <small>Art. 26(2)</small>
                        </div>
                        <Word verdict="cannot-tell" />
                      </li>
                      <li className="kh-rule">
                        <VerdictMark verdict="cannot-tell" />
                        <div>
                          <b>Telling candidates an AI is used</b>
                          <small>Art. 26(11)</small>
                        </div>
                        <Word verdict="cannot-tell" />
                      </li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="kh-colhead">Where we found it</h4>
                    <div className="kh-browser" data-kh="page">
                      <div className="kh-chrome" aria-hidden="true">
                        <span className="kh-dots">
                          <i />
                          <i />
                          <i />
                        </span>
                        <span className="kh-url">screenwise.example/product</span>
                      </div>
                      <div className="kh-page">
                        <small>ScreenWise</small>
                        <p className="kh-page-title">Hire faster with ScreenWise</p>
                        <p>
                          <mark data-kh="mark">
                            <span data-kh="quote">Ranks every applicant from 1 to 100</span>
                          </mark>{" "}
                          and <mark data-kh="mark">hides the bottom half</mark> from your
                          recruiters.
                        </p>
                      </div>
                    </div>
                    <p className="kh-source">
                      <span>Annex III, point 4 covers employment and workers’ management.</span>
                      <span className="kh-chip kh-chip--ink">BINDING</span>
                    </p>
                  </div>
                  {link && (
                    <svg
                      className="kh-wire"
                      data-kh="wire"
                      role="img"
                      aria-label="A line from the open rule to the first quote on the page that shows why it applies"
                    >
                      <path
                        d={link.d}
                        pathLength={1}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <circle data-kh="dot" cx={link.x1} cy={link.y1} r="4.5" fill="currentColor" />
                      <circle data-kh="dot" cx={link.x2} cy={link.y2} r="4.5" fill="currentColor" />
                    </svg>
                  )}
                </div>
              </section>

              <section className="kh-scene" data-kh="scene" aria-labelledby="story-3">
                <h3 id="story-3" className="kh-h3">
                  Four things to do for your team.
                </h3>
                <div className="kh-board">
                  {COLUMNS.map((col) => (
                    <div key={col.name}>
                      <h4 className="kh-colhead">{col.name}</h4>
                      <ul className="kh-cards">
                        {col.cards.map((c) => (
                          <li
                            key={c.title}
                            className="kh-card"
                            data-kh="card"
                            data-drag={c.drag ? "true" : undefined}
                          >
                            <p className="kh-card-rule">
                              <VerdictMark verdict={c.verdict} size="sm" />
                              {c.rule}
                            </p>
                            <p className="kh-card-title">{c.title}</p>
                            <p className="kh-card-foot">
                              <span>
                                {c.due !== "2 days ago" && <Calendar />}
                                {c.due}
                              </span>
                              <span className="kh-avatar" data-who={c.who}>
                                <span aria-hidden="true">{c.who}</span>
                                <span className="kh-sr">Owner: {c.who}</span>
                              </span>
                            </p>
                          </li>
                        ))}
                      </ul>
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
