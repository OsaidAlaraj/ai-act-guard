import { caseStore, expertStore, staffStore, testCaseStore } from "@aag/db";
import { LEGAL_CONTENT_VERSION, RULEBOOK_VERSION } from "@aag/engine";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentExpert, database, expertSettings } from "../../../../server/expert";
import { changeRole, removePerson } from "../../admin-actions";
import { InvitePerson } from "../../InvitePerson";
import { ConfirmButton } from "../../ConfirmButton";
import { READINGS_PER_VISITOR } from "../../../../server/limit";
import { day } from "../../Queue";

export const metadata = { title: "Team and system" };

const DEFAULT_CALL_CAP = 60;

export default async function TeamPage() {
  const me = await currentExpert();
  if (!me) redirect("/expert/sign-in");
  const db = await database();
  const joined = await expertStore(db).list();
  const cases = await caseStore(db).listWithState();
  const tests = await testCaseStore(db).list();
  const hosted = expertSettings()?.emails ?? [];
  const staff = await staffStore(db).list();
  const isAdmin = me.role === "admin";
  const now = new Date();
  const provider = process.env.AAG_MODEL_PROVIDER;
  const model = process.env.AAG_MODEL_ID;
  const settings: readonly (readonly [string, string])[] = [
    [
      "Model",
      provider
        ? `${provider}${model ? ` · ${model}` : ""}`
        : "None set: page reading and case descriptions are off",
    ],
    ["Model calls per kind of use", process.env.AAG_MODEL_CALL_CAP || String(DEFAULT_CALL_CAP)],
    ["Page readings per visitor", `${READINGS_PER_VISITOR} in ten minutes`],
    [
      "Visitor address header",
      process.env.AAG_TRUSTED_IP_HEADER
        ? `Set (${process.env.AAG_TRUSTED_IP_HEADER})`
        : "Not set: all visitors share one limit",
    ],
    ["Database", process.env.DATABASE_URL ? "Neon" : "On this computer"],
    ["Legal content version", LEGAL_CONTENT_VERSION],
    ["Escalation rulebook version", RULEBOOK_VERSION],
  ];

  return (
    <div className="expert">
      <h1>Team and system</h1>
      <p className="muted">Who can sign in, how the tool is set up, and what it holds.</p>

      <section className="card" aria-labelledby="people">
        <h2 id="people">People</h2>
        <p className="muted">
          You are signed in as {me.email} ({me.role}).{" "}
          {isAdmin
            ? "Admins run the site; experts work on cases and test cases."
            : "Only an admin can add or remove people."}
        </p>
        <div className="table-wrap">
          <table className="data team">
            <caption className="sr-only">People who can sign in</caption>
            <thead>
              <tr>
                <th scope="col">Address</th>
                <th scope="col">Role</th>
                <th scope="col">Account</th>
                {isAdmin && <th scope="col">Change</th>}
              </tr>
            </thead>
            <tbody>
              {[
                ...hosted.map((email) => ({ email, role: "admin", fixed: true as const })),
                ...staff,
              ]
                .filter((p, i, all) => all.findIndex((q) => q.email === p.email) === i)
                .map((p) => {
                  const account = joined.find((u) => u.email.toLowerCase() === p.email);
                  const fixed = "fixed" in p || p.email === me.email;
                  const waiting =
                    "inviteExpires" in p && p.inviteExpires
                      ? p.inviteExpires > now
                        ? `Invited, code valid until ${day.format(p.inviteExpires)}`
                        : "Invited, the code ran out"
                      : "Invited";
                  return (
                    <tr key={p.email}>
                      <th scope="row">{p.email}</th>
                      <td>
                        <span className={`role ${p.role}`}>
                          {p.role === "admin" ? "Admin" : "Expert"}
                        </span>
                      </td>
                      <td>{account ? `Created ${day.format(account.createdAt)}` : waiting}</td>
                      {isAdmin && (
                        <td>
                          {fixed ? (
                            <span className="muted small">
                              {"fixed" in p ? "Owner · can’t be removed" : "—"}
                            </span>
                          ) : (
                            <span className="people-actions">
                              <form action={changeRole}>
                                <input type="hidden" name="email" value={p.email} />
                                <input
                                  type="hidden"
                                  name="role"
                                  value={p.role === "admin" ? "expert" : "admin"}
                                />
                                <ConfirmButton
                                  className="quiet swap-role"
                                  ask={`Make ${p.email} ${p.role === "admin" ? "an expert" : "an admin"}?`}
                                >
                                  Make {p.role === "admin" ? "expert" : "admin"}
                                </ConfirmButton>
                              </form>
                              <form action={removePerson}>
                                <input type="hidden" name="email" value={p.email} />
                                <ConfirmButton
                                  className="quiet remove"
                                  ask={`Remove ${p.email}? They can no longer sign in.`}
                                >
                                  Remove
                                </ConfirmButton>
                              </form>
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              {joined
                .filter(
                  (u) =>
                    !hosted.includes(u.email.toLowerCase()) &&
                    !staff.some((p) => p.email === u.email.toLowerCase()),
                )
                .map((u) => (
                  <tr key={u.id}>
                    <th scope="row">{u.email}</th>
                    <td>—</td>
                    <td>Has an account, no longer allowed in</td>
                    {isAdmin && <td />}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        {isAdmin && <InvitePerson />}
      </section>

      <section className="card" aria-labelledby="system">
        <h2 id="system">System</h2>
        <dl className="facts">
          {settings.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="card" aria-labelledby="data">
        <h2 id="data">Data</h2>
        <dl className="facts">
          <div>
            <dt>Cases sent to experts</dt>
            <dd>{cases.length}</dd>
          </div>
          <div>
            <dt>Test cases written</dt>
            <dd>{tests.length}</dd>
          </div>
        </dl>
        <p className="data-actions">
          <Link href="/expert/test-cases" className="primary">
            Open test cases
          </Link>
          <a href="/expert/export" download className="secondary">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 4v11m0 0-5-5m5 5 5-5M5 20h14" />
            </svg>
            Download for the test runner
          </a>
        </p>
        <p className="muted small">
          The download holds the test cases and the experts’ corrections.
        </p>
      </section>
    </div>
  );
}
