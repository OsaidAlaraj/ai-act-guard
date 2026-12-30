"use client";

import { useRef } from "react";
import { Btn, ask } from "../../brightline/ui";

/** Asks first, then sends the form that deletes the account and everything under it. */
export function DeleteAccount() {
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action="/api/account/delete" method="post">
      <Btn
        kind="stop"
        onClick={async () => {
          const yes = await ask({
            title: "Delete your account?",
            text: "This deletes your email, every saved report, and every help request with its messages and files. It cannot be undone.",
            yes: "Delete everything",
            stop: true,
          });
          if (yes) form.current?.requestSubmit();
        }}
      >
        Delete my account
      </Btn>
    </form>
  );
}
