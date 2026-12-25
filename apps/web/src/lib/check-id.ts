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
}

export const wasSent = (id: string) => read(SENT) === id;
export const markSent = (id: string) => write(SENT, id);
