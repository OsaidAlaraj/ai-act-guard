"use client";

import { useActionState } from "react";
import { Btn, CopyText, Field } from "../../brightline/ui";
import { invitePerson, type InviteState } from "./admin-actions";

/** Adds a person. The one-time code is shown here, once, for the admin to pass on. */
export function InvitePerson() {
  const [state, action, pending] = useActionState<InviteState, FormData>(invitePerson, {});
  return (
    <>
      <form action={action} className="people-add invite">
        <Field
          label="Add a person: their email"
          name="email"
          type="email"
          required
          autoComplete="off"
          fault={state.problem}
        />
        <Field as="select" label="Role" name="role" defaultValue="expert">
          <option value="expert">Expert (cases, test cases)</option>
          <option value="admin">Admin (everything, including the website)</option>
        </Field>
        <Btn kind="main" type="submit" busy={pending}>
          Add and make a code
        </Btn>
      </form>
      <div role="status">
        {state.code && (
          <div className="offer">
            <p>
              <b>Give this code to {state.email}.</b> It is shown only now and works for 7 days.
            </p>
            <p className="code">{state.code}</p>
            <div className="acts">
              <CopyText text={state.code} label="Copy code" />
            </div>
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
