import type { StepVerdict } from "@aag/engine";
import { cn } from "cn";
import { Check, CircleHelp, Minus } from "lucide-react";
import Link from "next/link";
import { VERDICT_WORD } from "../../components/keel/verdict";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { AvatarStack } from "./Avatar";
import { CASE_STEPS } from "./case-standing";
import { expertReason, LEVEL_LABELS } from "./labels";

const VERDICT_STYLE = {
  applies: { icon: Check, className: "border-primary bg-primary text-primary-foreground" },
  "cannot-tell": {
    icon: CircleHelp,
    className: "border-dashed border-[#b54708] bg-[#fffaeb] text-[#b54708]",
  },
  "does-not-apply": { icon: Minus, className: "" },
} as const;

/** What a verdict means for the person who reads the desk, in words. */
function meaning(counts: Readonly<Record<StepVerdict, number>> | undefined, reason: string) {
  if (!counts) return expertReason(reason);
  const open = counts["cannot-tell"];
  if (open > 0) return `${open} ${open === 1 ? "rule needs" : "rules need"} your judgment`;
  const applies = counts.applies;
  if (applies > 0) return `${applies} ${applies === 1 ? "rule applies" : "rules apply"}`;
  return "No rule applies";
}

/** One case on the desk: verdict, who, how far it has come, who worked on it. */
export function DeskRow({
  id,
  tool,
  company,
  role,
  level,
  highStakes,
  date,
  reason,
  verdict,
  counts,
  step,
  people,
  note,
}: {
  id: string;
  tool: string;
  company: string;
  role: string;
  level: string;
  highStakes: boolean;
  date: string;
  reason: string;
  verdict: StepVerdict | undefined;
  counts: Readonly<Record<StepVerdict, number>> | undefined;
  step: number;
  people: readonly string[];
  /** A line the customer left or a change they made: shown under the meaning. */
  note?: string | undefined;
}) {
  const style = verdict ? VERDICT_STYLE[verdict] : undefined;
  return (
    <li>
      <Card className="shad-page gap-4 px-5 py-5 transition-colors duration-200 hover:border-foreground/25 lg:grid lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] lg:gap-8">
        <div className="flex flex-col items-start gap-1">
          <Link className="flex flex-col" href={`/expert/${id}`}>
            <span className="text-[1.375rem] tracking-tight">{tool}</span>
            <span className="text-sm text-muted-foreground">{company}</span>
          </Link>
          <span className="text-[13px] text-muted-foreground">
            {[
              role.charAt(0).toUpperCase() + role.slice(1),
              LEVEL_LABELS[level] ?? level,
              date,
            ].join(" · ")}
            {highStakes && <strong className="font-medium text-foreground"> · High stakes</strong>}
          </span>
          <Button size="sm" className="mt-3" asChild>
            <Link href={`/expert/${id}`}>
              Open case<span className="sr-only"> {tool}</span>
            </Link>
          </Button>
        </div>
        <div className="flex flex-col items-start gap-1.5 text-sm text-muted-foreground">
          <Badge variant="outline" className={cn("gap-1.5 text-sm", style?.className)}>
            {style && <style.icon aria-hidden="true" />}
            {verdict ? VERDICT_WORD[verdict] : "Not shown"}
          </Badge>
          <span>{meaning(counts, reason)}</span>
          {note && <span className="break-all">{note}</span>}
        </div>
        <div className="flex flex-col items-start gap-2 lg:items-end">
          <span className="flex gap-1" role="img" aria-label={`Step ${step} of ${CASE_STEPS}`}>
            {Array.from({ length: CASE_STEPS }, (_, i) => (
              <i
                key={i}
                className={cn("h-[3px] w-6 rounded-full", i < step ? "bg-primary" : "bg-border")}
              />
            ))}
          </span>
          <span className="text-[13px] text-muted-foreground">
            Step {step} of {CASE_STEPS}
          </span>
          <AvatarStack emails={people} />
        </div>
      </Card>
    </li>
  );
}
