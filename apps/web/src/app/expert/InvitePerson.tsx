"use client";

import { useActionState } from "react";
import { invitePerson, type InviteState } from "./admin-actions";

/** Adds a person. The one-time code is shown here, once, for the admin to pass on. */
export function InvitePerson() {
  const [state, action, pending] = useActionState<InviteState, FormData>(invitePerson, {});
  return (
    <form action={action} className="invite">
      <h3>Add a person</h3>
      <div className="invite-row">
        <label className="field">
          Email
          <input name="email" type="email" required autoComplete="off" />
        </label>
        <label className="field">
          Role
          <select name="role" defaultValue="expert">
            <option value="expert">Expert (cases, test cases)</option>
            <option value="admin">Admin (everything, including the website)</option>
          </select>
        </label>
        <button type="submit" className="primary" disabled={pending}>
          Add and make a code
        </button>
      </div>
      {state.problem && (
        <p className="error" role="alert">
          {state.problem}
        </p>
      )}
      {state.code && (
        <div className="code-box" role="status">
          <p>
            <strong>Give this code to {state.email}.</strong> It is shown only now and works for 7
            days.
          </p>
          <p className="code">{state.code}</p>
          <p className="muted small">
            They open the expert sign-in page, choose “First time here”, and use their email, a
            password of at least 12 characters and this code.
          </p>
        </div>
      )}
    </form>
  );
}
