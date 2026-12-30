"use client";
// What the result screen says to the server. One function per thing it can do, so the screen holds
// no fetch of its own and the opt-in rules (a case reaches the experts only when sent) live here.
import { useEffect, useState } from "react";
import type { ChecklistAnswerMap } from "@aag/engine";
import {
  attachedTool,
  checkId,
  forgetAttachedTool,
  keepsCopy,
  markSent,
  wasSent,
} from "./check-id";
import { exportName } from "./file-name";
import type { Flow } from "./flow";

const json = (url: string, body: object, signal?: AbortSignal) =>
  fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: signal ?? null,
  });

export interface AccountStatus {
  open: boolean;
  email: string | null;
}

let lastStatus: { at: number; reply: Promise<AccountStatus | undefined> } | undefined;
/** One status request is shared by everything on the screen that asks within a few seconds. */
function loadStatus(): Promise<AccountStatus | undefined> {
  if (lastStatus && Date.now() - lastStatus.at < 5_000) return lastStatus.reply;
  const reply = fetch("/api/account/status")
    .then((r) => (r.ok ? (r.json() as Promise<AccountStatus>) : undefined))
    .catch(() => undefined);
  lastStatus = { at: Date.now(), reply };
  return reply;
}

/** Whether accounts are open and who is signed in; nothing until the answer arrives. */
export function useAccountStatus(): AccountStatus | undefined {
  const [status, setStatus] = useState<AccountStatus>();
  useEffect(() => {
    let live = true;
    void loadStatus().then((s) => live && setStatus(s));
    return () => {
      live = false;
    };
  }, []);
  return status;
}

/** Adds a finished result to the log the experts read, unless the person turned that off. */
export function logResult(flow: Flow, signal?: AbortSignal) {
  if (!keepsCopy()) return;
  void json("/api/log", { ...flow, check: checkId() }, signal).catch(() => undefined);
}

/** Keeps a case the person already sent up to date with their latest answers. */
export function refreshSentCase(flow: Flow, signal?: AbortSignal): Promise<boolean> | undefined {
  const check = checkId();
  if (!wasSent(check)) return undefined;
  return json("/api/cases", { ...flow, check }, signal).then(
    (r) => r.ok,
    () => false,
  );
}

/** Sends the case: with no address it only goes to be checked; with one, the person asks to talk. */
export async function sendCase(flow: Flow, email?: string): Promise<boolean> {
  const check = checkId();
  const extra = email ? { expertRequested: true, email } : { send: true };
  const response = await json("/api/cases", { ...flow, check, ...extra }).catch(() => undefined);
  if (response?.ok) markSent(check);
  return Boolean(response?.ok);
}

export type SaveOutcome =
  { kind: "saved" } | { kind: "emailed"; email: string } | { kind: "failed"; text: string };

/** Files the report in the account, or emails a sign-in link when there is no account open yet. */
export async function saveReport(flow: Flow, email?: string): Promise<SaveOutcome> {
  const send = (toolId?: string) =>
    json("/api/account/save", {
      ...flow,
      check: checkId(),
      ...(email ? { email } : {}),
      ...(toolId ? { toolId } : {}),
    });
  try {
    const toolId = attachedTool(flow.tool);
    let response = await send(toolId);
    // The tool was removed since: the check is filed by its name instead.
    if (response.status === 404 && toolId) {
      forgetAttachedTool();
      response = await send();
    }
    const body = (await response.json().catch(() => ({}))) as {
      emailed?: boolean;
      signedIn?: boolean;
    };
    if (response.status === 409) {
      return { kind: "failed", text: "Your account is full. Delete a saved report first." };
    }
    if (!response.ok) {
      return { kind: "failed", text: "We could not save it. Try again in a moment." };
    }
    if (body.signedIn || !email) return { kind: "saved" };
    return body.emailed
      ? { kind: "emailed", email }
      : { kind: "failed", text: "We could not send the link. Try again in a moment." };
  } catch {
    return { kind: "failed", text: "We could not save it. Try again in a moment." };
  }
}

/** Asks the server for the PDF of these answers and hands it to the browser. */
export async function downloadPdf(flow: Flow, checklist: ChecklistAnswerMap = {}) {
  const response = await json("/api/report", { ...flow, checklist });
  if (!response.ok) throw new Error(`Report failed: ${response.status}`);
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = exportName(flow.tool, "report", "pdf");
  link.click();
  // Some browsers start the download a moment after the click.
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}

/** A help request on one to-do, with the file the person may attach. */
export async function sendHelp(
  flow: Flow,
  documentType: string,
  note: string,
  file: File | undefined,
): Promise<{ ok: true; id: string; fileReason?: string } | { ok: false; status: number }> {
  const response = await json("/api/help", {
    report: JSON.stringify({ ...flow, check: checkId() }),
    documentType,
    note,
  }).catch(() => undefined);
  if (!response?.ok) return { ok: false, status: response?.status ?? 0 };
  const { id } = (await response.json()) as { id: string };
  if (!file) return { ok: true, id };
  const up = await fetch(`/api/help/${id}/files`, {
    method: "POST",
    headers: {
      "content-type": "application/octet-stream",
      "x-file-name": encodeURIComponent(file.name),
    },
    body: file,
  }).catch(() => undefined);
  if (up?.ok) return { ok: true, id };
  const reason = ((await up?.json().catch(() => ({}))) as { reason?: string } | undefined)?.reason;
  return { ok: true, id, fileReason: reason ?? "failed" };
}
