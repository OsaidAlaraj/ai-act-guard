"use client";
// The design system on one page, drawn with the parts the pages use.
import { useState } from "react";
import { Glow } from "../../brightline/glow";
import { Dial } from "../../brightline/ring";
import {
  Btn,
  Dialog,
  Empty,
  Fault,
  Field,
  Figure,
  Mark,
  Says,
  Tabs,
  Tick,
  toast,
} from "../../brightline/ui";
import { WORD, type Verdict } from "../../brightline/words";
import type { HomeSite } from "../../server/home-site";

const COLORS = [
  ["Orange", "--accent"],
  ["Orange, words", "--accent-text"],
  ["Bright", "--bright"],
  ["Warm 4", "--warm-4"],
  ["Warm 3", "--warm-3"],
  ["Warm 2", "--warm-2"],
  ["Warm 1", "--warm-1"],
  ["Ink", "--ink"],
  ["Card on black", "--night-2"],
  ["Muted", "--soft"],
  ["Edge", "--edge"],
  ["Dim", "--dim"],
  ["Control, pressed", "--fill-2"],
  ["Control", "--fill"],
  ["Row", "--tint-2"],
  ["Surface", "--tint"],
  ["Error", "--wrong"],
] as const;
const NOTE: Record<Verdict, string> = {
  applies: "A long, orange line. The rule covers this tool.",
  "cannot-tell": "A bright line. A missing fact would settle it.",
  "does-not-apply": "A short, dim line. Nothing to do.",
};
const NAMES: Record<string, string> = { a: "Applies", u: "Can’t tell yet", d: "Doesn’t apply" };

/** The shipped parts, on real engine output: the rings are the rules engine's own. */
export function Specimen({ site }: { site: HomeSite }) {
  const [tab, setTab] = useState<"a" | "b" | "c">("a"),
    [open, setOpen] = useState(false),
    [side, setSide] = useState(false),
    [on, setOn] = useState(true),
    [tool, setTool] = useState(1),
    [rule, setRule] = useState<number>(),
    now = site.hero[tool]!;
  return (
    <div className="spec">
      <header>
        <h1>One ring, 47 lines.</h1>
        <p className="lead">
          The logo is the instrument. Every rule has a fixed line; the ones that apply light up.
        </p>
      </header>
      <section className="spec-ring stage">
        <Glow />
        <Dial marks={now.marks} on={rule} onHover={setRule}>
          {rule === undefined ? (
            <>
              <b>{now.applies}</b>
              <span>of 47 apply</span>
            </>
          ) : (
            <>
              <span className="dial-name">{site.titles[rule]}</span>
              <span>{NAMES[now.marks[rule]!]}</span>
            </>
          )}
        </Dial>
        <div>
          <h2>The same tool always gives the same ring</h2>
          <p>
            The loose quarter holds rules 1 to 12: the banned uses, becoming the provider, and
            high-risk.
          </p>
          <div className="picks">
            {site.hero.map((h, i) => (
              <label key={h.label}>
                <input
                  type="radio"
                  name="spec-tool"
                  checked={i === tool}
                  onChange={() => setTool(i)}
                />
                <span>{h.label}</span>
              </label>
            ))}
          </div>
        </div>
      </section>
      <section>
        <h2>Three verdicts</h2>
        <ul className="spec-marks">
          {(Object.keys(WORD) as Verdict[]).map((v) => (
            <li key={v}>
              <Says verdict={v} />
              <p>{NOTE[v]}</p>
            </li>
          ))}
        </ul>
        <div className="spec-minis">
          <Figure of={{ applies: 4, cannotTell: 0, doesNotApply: 43 }} />
          <Btn small onClick={() => toast("Saved.")}>
            Show a notification
          </Btn>
        </div>
      </section>
      <section>
        <h2>Colour</h2>
        <ul className="spec-colors">
          {COLORS.map(([n, token]) => (
            <li key={n}>
              <i style={{ background: `var(${token})` }} />
              <b>{n}</b>
              <span>{token}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2>Type</h2>
        <p className="spec-type">Geist, set close</p>
        <p className="lead">Medium weight for headings, regular for reading.</p>
      </section>
      <section>
        <h2>Buttons</h2>
        <div className="acts">
          <Btn kind="main">Main</Btn>
          <Btn>Second</Btn>
          <Btn kind="quiet">Quiet</Btn>
          <Btn kind="stop">Delete</Btn>
          <Btn back>Back</Btn>
          <Btn kind="main" disabled>
            Not yet
          </Btn>
          <Btn busy>Working</Btn>
        </div>
      </section>
      <section>
        <h2>Fields</h2>
        <div className="pair">
          <Field label="Tool name" placeholder="ScreenWise" />
          <Field
            label="With a problem"
            value="ftp://"
            fault="Use a web address that starts with http:// or https://"
            readOnly
          />
        </div>
        <Tick checked={on} onChange={() => setOn(!on)} label="A choice that can be undone" />
        <Fault>Something went wrong, said in plain words.</Fault>
      </section>
      <section>
        <h2>Views</h2>
        <Tabs
          label="Example"
          tabs={[
            ["a", "Rules"],
            ["b", "To do"],
            ["c", "Report"],
          ]}
          value={tab}
          onChange={setTab}
        />
        <div
          role="tabpanel"
          id={`panel-${tab}`}
          aria-labelledby={`tab-${tab}`}
          className="spec-panel"
        >
          <Mark
            verdict={tab === "a" ? "applies" : tab === "b" ? "cannot-tell" : "does-not-apply"}
          />{" "}
          {tab === "a" ? "The rules" : tab === "b" ? "The steps" : "The report"}
        </div>
        <div className="acts">
          <Btn onClick={() => setOpen(true)}>Open a dialog</Btn>
          <Btn onClick={() => setSide(true)}>Open a drawer</Btn>
        </div>
      </section>
      <section>
        <h2>Nothing here yet</h2>
        <Empty title="Your desk is clear.">
          <p>An empty page says what will appear, and how.</p>
        </Empty>
      </section>
      <Dialog open={open} title="A question first" onClose={() => setOpen(false)}>
        <p>Dialogs say what will happen before it does.</p>
        <div className="acts">
          <Btn kind="main" onClick={() => setOpen(false)}>
            Good
          </Btn>
        </div>
      </Dialog>
      <Dialog open={side} side title="From the side" onClose={() => setSide(false)}>
        <p>Used for the menu and for your answers.</p>
      </Dialog>
    </div>
  );
}
