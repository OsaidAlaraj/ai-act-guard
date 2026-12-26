import { siteStore } from "@aag/db";
import { redirect } from "next/navigation";
import Link from "next/link";
import { currentAdmin, currentExpert, database } from "../../../../server/expert";
import { loadPage } from "../../../../server/site-content";
import { PAGE_KEYS, PAGE_TITLES, PAGES, type PageKey } from "../../../../site/defaults";
import { ContentEditor } from "../../ContentEditor";
import { EditHistory } from "../../EditHistory";

export const metadata = { title: "Website" };

export default async function WebsitePage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  if (!(await currentAdmin())) redirect("/expert");
  const { page } = await searchParams;
  const key: PageKey = PAGE_KEYS.find((k) => k === page) ?? "home";
  const doc = await loadPage(key);
  const edits = await siteStore(await database()).edits(100);
  return (
    <div className="expert">
      <h1>Website</h1>
      <p className="muted">
        Every word and picture on the public pages. Change what you like and press Save: the page
        changes at once. Wording this product never uses is refused when you save.
      </p>
      <nav className="filters" aria-label="Page">
        {PAGE_KEYS.map((k) => (
          <Link
            key={k}
            href={`/expert/website?page=${k}`}
            aria-current={k === key ? "page" : undefined}
          >
            {PAGE_TITLES[k]}
          </Link>
        ))}
      </nav>
      {/* A new key per page, so switching starts the editor from that page's own words. */}
      <ContentEditor
        key={key}
        page={key}
        initial={doc as never}
        shape={PAGES[key] as never}
        viewHref={key === "home" ? "/" : `/${key}`}
      />
      <EditHistory edits={edits} />
    </div>
  );
}
