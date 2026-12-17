"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

/** Asks before leaving while something typed is not saved: reload, close and in-app links. */
export function useLeaveWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const unload = (event: BeforeUnloadEvent) => event.preventDefault();
    const follow = (event: MouseEvent) => {
      const link = (event.target as Element).closest?.("a[href]");
      if (!link || link.getAttribute("target") === "_blank") return;
      if (window.confirm("You have unsaved text. Leave without saving?")) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", follow, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", follow, true);
    };
  }, [dirty]);
}

/** Watches one form on a server-rendered page for typed, unsaved text. */
export function UnsavedGuard({ form }: { form: string }) {
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    const node = document.getElementById(form);
    if (!node) return;
    const typed = () => setDirty(true);
    const sent = () => setDirty(false);
    node.addEventListener("input", typed);
    node.addEventListener("submit", sent);
    return () => {
      node.removeEventListener("input", typed);
      node.removeEventListener("submit", sent);
    };
  }, [form]);
  useLeaveWarning(dirty);
  return null;
}

/** Inside a form: says "Saved" once its action has finished. */
export function SavedNote() {
  const { pending } = useFormStatus();
  const sent = useRef(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (pending) sent.current = true;
    setSaved(!pending && sent.current);
  }, [pending]);
  return (
    <span role="status" className="muted small">
      {pending ? "Saving…" : saved ? "Saved." : ""}
    </span>
  );
}
