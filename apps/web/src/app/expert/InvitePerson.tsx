"use client";

import { useActionState } from "react";
import { Btn, Fault } from "../../brightline/ui";
import { invitePerson, type InviteState } from "./admin-actions";

/** Adds a person. The one-time code is shown here, once, for the admin to pass on. */
export function InvitePerson() {
  const [state, action, pending] = useActionState<InviteState, FormData>(invitePerson, {});
  return (
    <>
      <form action={action} className="people-add">
        <div className="field">
          <label htmlFor="invite-email">Add a person: their email</label>
          <input id="invite-email" name="email" type="email" required autoComplete="off" />
        </div>
        <div className="field">
          <label htmlFor="invite-role">Role</label>
          <select id="invite-role" name="role" defaultValue="expert">
            <option value="expert">Expert (cases, test cases)</option>
            <option value="admin">Admin (everything, including the website)</option>
          </select>
        </div>
        <Btn kind="main" type="submit" busy={pending}>
          Add and make a code
        </Btn>
        {!pending && <Fault>{state.problem}</Fault>}
      </form>
      <div role="status">
        {state.code && (
          <div className="offer">
            <p>
              <strong>Give this code to {state.email}.</strong> It is shown only now and works for 7
              days.
            </p>
            <p className="code">{state.code}</p>
            <p className="hint">
              They open the expert sign-in page, choose “First time here”, and use their email, a
              password of at least 12 characters and this code.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
