import Link from "next/link";
import { Code } from "../brightline/lost";
import { Page } from "../brightline/frames";
import { loadPage } from "../server/site-content";

export const metadata = { title: "Page not found" };

export default async function NotFound() {
  const home = await loadPage("home");
  return (
    <Page frame={home}>
      <section className="lost">
        <div>
          <h1>This page does not exist</h1>
          <p className="lead">The address may be wrong, or the page has moved.</p>
          <div className="acts">
            <Link className="btn btn-main" href="/check">
              Check your tool
            </Link>
            <Link className="btn btn-line" href="/">
              Go to the front page
            </Link>
          </div>
        </div>
        <Code n={404} />
      </section>
    </Page>
  );
}
