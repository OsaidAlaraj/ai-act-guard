import { siteStore } from "@aag/db";
import { redirect } from "next/navigation";
import { Choose } from "../../../../brightline/choose";
import { Top } from "../../../../brightline/shell";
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
    <>
      <Top
        title="Website"
        lead="Every word and picture on the public pages. Pick a section, change it, publish. Wording this product never uses is refused when you save."
      />
      <div className="filters">
        <Choose label="Page" name="page" options={PAGE_TITLES} value={key} empty="home" />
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
