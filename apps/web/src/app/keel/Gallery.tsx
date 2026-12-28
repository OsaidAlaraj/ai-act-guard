"use client";

import type { FullRuleId, StepVerdict } from "@aag/engine";
import { useState } from "react";
import { ruleTitle } from "../../lib/flow";
import { Button, buttonClass } from "../../components/keel/Button";
import { GlassWindow, ShellTabs } from "../../components/keel/Shell";
import { Tally } from "../../components/keel/Tally";
import { VerdictDisc } from "../../components/keel/VerdictDisc";
import { VERDICT_ORDER } from "../../components/keel/verdict";

interface Rule {
  readonly id: FullRuleId;
  readonly verdict: StepVerdict;
}

export function Gallery({ rules }: { rules: readonly Rule[] }) {
  const [tab, setTab] = useState("rules");
  const rows = (
    <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
      {rules.map((r) => (
        <li
          key={r.id}
          style={{ display: "flex", justifyContent: "space-between", padding: "12px 0" }}
        >
          <span>{ruleTitle(r.id)}</span>
          <VerdictDisc verdict={r.verdict} />
        </li>
      ))}
    </ul>
  );
  return (
    <main id="main" className="keel-stage">
      <GlassWindow
        rail={{
          label: "Sections",
          items: [
            { id: "home", label: "Home", href: "/", icon: "home" },
            { id: "parts", label: "Parts", href: "/keel", icon: "doc", current: true },
          ],
        }}
        bar={
          <>
            Assessments <span aria-hidden="true">›</span> <b>Sample tool at an invented company</b>
            <div className="keel-bar-actions">
              <a className={buttonClass("secondary")} href="/keel">
                PDF
              </a>
              <Button variant="primary">Share report</Button>
            </div>
          </>
        }
        tabs={
          <ShellTabs
            label="Parts"
            active={tab}
            onSelect={setTab}
            tabs={[
              { id: "rules", label: "Rules", count: rules.length, content: null },
              { id: "marks", label: "Marks", content: null },
            ]}
          />
        }
      >
        <p className="keel-label">Indicative assessment, not legal advice</p>
        <h1 className="keel-headline">Shared parts, on real engine output.</h1>
        <div style={{ margin: "28px 0" }}>
          <Tally verdicts={rules.map((r) => r.verdict)} />
        </div>
        <h2 className="keel-label">{tab === "rules" ? "Rules" : "The three verdicts"}</h2>
        {tab === "rules" ? (
          rows
        ) : (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 12 }}>
            {VERDICT_ORDER.map((v) => (
              <li key={v}>
                <VerdictDisc verdict={v} />
              </li>
            ))}
          </ul>
        )}
      </GlassWindow>
    </main>
  );
}
