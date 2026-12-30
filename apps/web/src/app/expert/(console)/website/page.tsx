import { siteStore } from "@aag/db";
import { redirect } from "next/navigation";
import { currentAdmin, currentExpert, database } from "../../../../server/expert";
import { loadPage } from "../../../../server/site-content";
import { PAGE_KEYS, PAGE_TITLES, PAGES, type PageKey } from "../../../../site/defaults";
import { ContentEditor } from "../../ContentEditor";
import { Top, Views } from "../../desk-parts";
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
    <>
      <Top
        title="Website"
        lead="Every word and picture on the public pages: the price and who is responsible for the data show only once filled in. Pick a section, change it, publish. Wording this product never uses is refused."
      />
      <div className="filters">
        <Views
          label="Page"
          items={PAGE_KEYS.map((k) => ({
            href: `/expert/website?page=${k}`,
            text: PAGE_TITLES[k],
            on: k === key,
          }))}
        />
      </div>
      {/* A new key per page, so switching starts the editor from that page's own words. */}
      <ContentEditor
        key={key}
        page={key}
        initial={doc as never}
        shape={PAGES[key] as never}
        viewHref={key === "home" ? "/" : `/${key}`}
      />
      <EditHistory edits={edits} />
    </>
  );
}
