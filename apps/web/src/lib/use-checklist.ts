"use client";

import type { ChecklistAnswer, ChecklistAnswerMap } from "@aag/engine";
import { useCallback, useEffect, useRef, useState } from "react";
import { browserChecklistStore } from "./checklist-store";

/**
 * The vendor-checklist answers of one check, kept in the browser session through the store port.
 * The answers load after the page does, so the first paint is the unanswered list.
 */
export function useChecklist(check: string) {
  const [answers, setAnswers] = useState<ChecklistAnswerMap>({});
  const latest = useRef(answers);
  /** False once a save has failed: the answers then last only until the page is reloaded. */
  const [saved, setSaved] = useState(true);
  useEffect(() => {
    let live = true;
    void browserChecklistStore.load(check).then((saved) => {
      if (!live) return;
      latest.current = saved;
      setAnswers(saved);
    });
    return () => {
      live = false;
    };
  }, [check]);
  /** Sets one answer, or takes it back when `answer` is undefined. */
  const answer = useCallback(
    (id: string, value: ChecklistAnswer | undefined) => {
      const next = Object.fromEntries(
        Object.entries({ ...latest.current, [id]: value }).filter(([, v]) => v !== undefined),
      ) as ChecklistAnswerMap;
      latest.current = next;
      setAnswers(next);
      browserChecklistStore.save(check, next).then(
        () => setSaved(true),
        () => setSaved(false),
      );
    },
    [check],
  );
  return [answers, answer, saved] as const;
}
