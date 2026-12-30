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
import { Top } from "../../desk-parts";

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

  const rowsOf = [
    ...hosted.map((email) => ({ email, role: "admin", fixed: true as const })),
    ...staff,
  ].filter((p, i, all) => all.findIndex((q) => q.email === p.email) === i);

  return (
    <>
      <Top
        title={isAdmin ? "Team and system" : "System"}
        lead="Who can sign in, how the tool is set up, and what it holds."
      />
      <div className="dsections">
        <section aria-labelledby="people">
          <h2 id="people">People</h2>
          <p>
            You are signed in as {me.email} ({me.role}).{" "}
            {isAdmin
              ? "Admins run the site; experts work on cases and test cases."
              : "Only an admin can add or remove people."}
          </p>
          <div className="table-wrap" tabIndex={0} role="region" aria-label="People table">
            <table className="dtable">
              <caption className="sr">People who can sign in</caption>
              <thead>
                <tr>
                  <th scope="col">Address</th>
                  <th scope="col">Role</th>
                  <th scope="col">Account</th>
                  {isAdmin && <th scope="col">Change</th>}
                </tr>
              </thead>
              <tbody>
                {rowsOf.map((p) => {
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
                      <td data-label="Role">{p.role === "admin" ? "Admin" : "Expert"}</td>
                      <td data-label="Account">
                        {account ? `Created ${day.format(account.createdAt)}` : waiting}
                      </td>
                      {isAdmin && (
                        <td data-label="Change">
                          {fixed ? (
                            <small>
                              {"fixed" in p ? "Owner, can’t be removed" : "This is you"}
                            </small>
                          ) : (
                            <span className="acts">
                              <form action={changeRole}>
                                <input type="hidden" name="email" value={p.email} />
                                <input
                                  type="hidden"
                                  name="role"
                                  value={p.role === "admin" ? "expert" : "admin"}
                                />
                                <ConfirmButton
                                  title="Change this role?"
                                  question={`Make ${p.email} ${p.role === "admin" ? "an expert" : "an admin"}?`}
                                  yes="Change role"
                                >
                                  Make {p.role === "admin" ? "expert" : "admin"}
                                  <span className="sr">: {p.email}</span>
                                </ConfirmButton>
                              </form>
                              <form action={removePerson}>
                                <input type="hidden" name="email" value={p.email} />
                                <ConfirmButton
                                  title="Remove this person?"
                                  question={`${p.email} can no longer sign in.`}
                                  yes="Remove"
                                  className="btn btn-quiet btn-small"
                                >
                                  Remove<span className="sr"> {p.email}</span>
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
                      <td data-label="Role">—</td>
                      <td data-label="Account">Has an account, no longer allowed in</td>
                      {isAdmin && <td />}
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
          {isAdmin && <InvitePerson />}
        </section>

        <section aria-labelledby="system">
          <h2 id="system">System</h2>
          <dl className="facts2">
            {settings.map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="data">
          <h2 id="data">Data</h2>
          <dl className="facts2">
            <div>
              <dt>Cases sent to experts</dt>
              <dd>{cases.length}</dd>
            </div>
            <div>
              <dt>Test cases written</dt>
              <dd>{tests.length}</dd>
            </div>
          </dl>
          <p>The download holds the test cases and the experts’ corrections.</p>
          <div className="acts">
            <Link href="/expert/test-cases" className="btn btn-line">
              Open test cases
            </Link>
            <a href="/expert/export" download className="btn btn-line">
              Download for the test runner
            </a>
          </div>
        </section>
      </div>
    </>
  );
}
