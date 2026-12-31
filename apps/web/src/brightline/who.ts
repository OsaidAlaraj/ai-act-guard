"use client";
// Who is signed in in this browser, for every header on the public side. The pages are static, so
// a header asks /api/session after it loads. One list of links comes out of it: the one place that
// decides between "Sign in", "Your account" and "Expert console".
import { useEffect, useState } from "react";

export interface Who {
  customer: boolean;
  expert: boolean;
}
/** Undefined until the answer is in, so a header can hold its place without saying "Sign in" first. */
export function useWho(): Who | undefined {
  const [who, setWho] = useState<Who>();
  useEffect(() => {
    let gone = false;
    fetch("/api/session", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : undefined))
      .then((v: { customer?: boolean; expert?: boolean } | undefined) => {
        if (!gone) setWho({ customer: !!v?.customer, expert: !!v?.expert });
      })
      .catch(() => !gone && setWho({ customer: false, expert: false }));
    return () => {
      gone = true;
    };
  }, []);
  return who;
}

/** Signed out: Sign in. A customer: Your account. An expert: Expert console. Both: both. Nothing while loading. */
export function whoLinks(
  who: Who | undefined,
  signIn: { label: string; href: string } = { label: "Sign in", href: "/account" },
): { label: string; href: string }[] {
  if (!who) return [];
  return [
    ...(who.customer ? [{ label: "Your account", href: signIn.href }] : []),
    ...(who.expert ? [{ label: "Expert console", href: "/expert" }] : []),
    ...(who.customer || who.expert ? [] : [signIn]),
  ];
}
