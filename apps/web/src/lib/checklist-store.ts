// The vendor checklist's answers, kept in this browser tab under the check's id. It is the first
// adapter of ChecklistStorePort; a signed-in store can replace it without the screen changing.
import {
  parseChecklistAnswers,
  type ChecklistAnswerMap,
  type ChecklistStorePort,
} from "@aag/engine";

const PREFIX = "aag-checklist:";

/** The part of sessionStorage the adapter uses, so a test can hand in a fake. */
type Storage = Pick<globalThis.Storage, "getItem" | "setItem">;

export function createBrowserChecklistStore(
  source: Storage | (() => Storage | undefined),
): ChecklistStorePort {
  // Held for the life of the page, so a blocked storage still keeps answers until reload.
  const held = new Map<string, ChecklistAnswerMap>();
  const get = (): Storage | undefined => {
    try {
      return typeof source === "function" ? (source as () => Storage | undefined)() : source;
    } catch {
      return undefined;
    }
  };
  return {
    async load(reportKey) {
      try {
        const raw = get()?.getItem(PREFIX + reportKey);
        if (raw) return parseChecklistAnswers(JSON.parse(raw));
      } catch {
        // Bad JSON or blocked storage: fall back to what this page holds.
      }
      return held.get(reportKey) ?? {};
    },
    async save(reportKey, answers) {
      held.set(reportKey, answers);
      // The answers last as long as the page either way; a failed write is said, not hidden, so
      // the screen can tell the person they will be gone after a reload.
      const storage = get();
      if (!storage) throw new Error("No browser storage to keep the answers in");
      storage.setItem(PREFIX + reportKey, JSON.stringify(answers));
    },
  };
}

/** The store the screen uses: this tab's sessionStorage. */
export const browserChecklistStore = createBrowserChecklistStore(() =>
  typeof sessionStorage === "undefined" ? undefined : sessionStorage,
);
