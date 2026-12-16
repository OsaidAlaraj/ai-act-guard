import { caseStore, expertStore, testCaseStore } from "@aag/db";
import { LEGAL_CONTENT_VERSION, RULEBOOK_VERSION } from "@aag/engine";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentExpert, database, expertSettings } from "../../../../server/expert";
import { READINGS_PER_VISITOR } from "../../../../server/limit";
import { day } from "../../Queue";

export const metadata = { title: "Team and system · AI Act Guard" };

const DEFAULT_CALL_CAP = 60;

export default async function TeamPage() {
  const me = await currentExpert();
  if (!me) redirect("/expert/sign-in");
  const db = await database();
  const joined = await expertStore(db).list();
  const cases = await caseStore(db).listWithState();
  const tests = await testCaseStore(db).list();
  const invited = expertSettings()?.emails ?? [];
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

      <section className="card" aria-labelledby="experts">
        <h2 id="experts">Experts</h2>
        <p className="muted">
          Only invited addresses can create an account. You are signed in as {me.email}.
        </p>
        <div className="table-wrap">
          <table className="data">
            <caption className="sr-only">Invited experts</caption>
            <thead>
              <tr>
                <th scope="col">Address</th>
                <th scope="col">Account</th>
              </tr>
            </thead>
            <tbody>
              {invited.map((email) => {
                const account = joined.find((u) => u.email.toLowerCase() === email);
                return (
                  <tr key={email}>
                    <th scope="row">{email}</th>
                    <td>
                      {account
                        ? `Created ${day.format(account.createdAt)}`
                        : "Invited, not signed up yet"}
                    </td>
                  </tr>
                );
              })}
              {joined
                .filter((u) => !invited.includes(u.email.toLowerCase()))
                .map((u) => (
                  <tr key={u.id}>
                    <th scope="row">{u.email}</th>
                    <td>Has an account, no longer on the invite list</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <p className="muted">The invite list is changed where the site is set up, not here.</p>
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
        <p>
          <a href="/expert/export" download>
            Download test cases and corrections for the test runner
          </a>
          {" · "}
          <Link href="/expert/test-cases">Open test cases</Link>
        </p>
      </section>
    </div>
  );
}
