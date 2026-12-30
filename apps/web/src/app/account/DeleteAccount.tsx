"use client";

import { Btn, ask } from "../../brightline/ui";

/** Asks, then posts the form the route expects: it ends the session and says the account is gone. */
export function DeleteAccount() {
  async function wipe() {
    const yes = await ask({
      title: "Delete your account?",
      text: "This deletes your email, every saved report, every tool, every to-do note, and every help request with its messages and files. It cannot be undone.",
      yes: "Yes, delete my account",
      stop: true,
    });
    if (!yes) return;
    const form = document.createElement("form");
    form.method = "post";
    form.action = "/api/account/delete";
    document.body.append(form);
    form.submit();
  }
  return (
    <Btn kind="stop" onClick={() => void wipe()}>
      Delete my account
    </Btn>
  );
}
