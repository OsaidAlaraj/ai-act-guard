// One random id per check, kept in this tab. A changed answer then updates the same case and log
// row. Nothing about the person is in it.
const ID = "aag-check";
const SENT = "aag-sent";

function read(key: string): string {
  try {
    return sessionStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function write(key: string, value: string) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Storage blocked: the id lasts as long as the page.
  }
}

let held = "";
export function checkId(): string {
  held = read(ID) || held || crypto.randomUUID();
  write(ID, held);
  return held;
}

/** Continues a check that was saved: the same id, so nothing is counted or queued twice. */
export function resumeCheck(id: string) {
  held = id;
  write(ID, id);
}

export function newCheck() {
  held = "";
  write(ID, "");
  setKeepCopy(true);
}

const NO_COPY = "aag-no-copy";
let turnedOff = false;
/** The experts' copy of a result: on unless the person turns it off for this check. */
export const keepsCopy = () => !turnedOff && read(NO_COPY) !== "1";
export function setKeepCopy(keep: boolean) {
  turnedOff = !keep;
  write(NO_COPY, keep ? "" : "1");
}

export const wasSent = (id: string) => read(SENT) === id;
export const markSent = (id: string) => write(SENT, id);

const ATTACH = "aag-attach";
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The next save of a check of this tool name goes under this tool of the customer's list. */
export function attachTool(toolId: string, name: string) {
  write(ATTACH, JSON.stringify({ toolId, name }));
}

/**
 * The tool chosen for the check on screen: only while the check still carries that tool's name.
 * (Not tied to the check's id, which changes when the person edits the company name.) A check
 * started later for another tool does not go into it.
 */
export function attachedTool(toolName: string): string | undefined {
  try {
    const held = JSON.parse(read(ATTACH)) as { toolId?: unknown; name?: unknown };
    return typeof held.toolId === "string" &&
      typeof held.name === "string" &&
      same(held.name, toolName)
      ? held.toolId
      : undefined;
  } catch {
    return undefined;
  }
}

export const forgetAttachedTool = () => write(ATTACH, "");
