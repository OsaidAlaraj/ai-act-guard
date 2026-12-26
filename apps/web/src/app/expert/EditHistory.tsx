import { PAGE_KEYS, PAGE_TITLES } from "../../site/defaults";

export interface Edit {
  id: number;
  createdAt: Date;
  page: string;
  action: string;
  author: string;
  detail: string;
}

const when = (date: Date) => `${date.toISOString().slice(0, 16).replace("T", " ")} UTC`;
const pageName = (page: string) => {
  const key = PAGE_KEYS.find((k) => k === page);
  return key ? PAGE_TITLES[key] : "Picture library";
};
const what = ({ action, detail }: Edit) => {
  if (!detail) return action;
  return action === "picture uploaded" ? `${action}: ${detail}` : `${action}, changed: ${detail}`;
};

/** Who changed the public pages and when, newest first. */
export function EditHistory({ edits }: { edits: readonly Edit[] }) {
  return (
    <section aria-labelledby="edit-history">
      <h2 id="edit-history">Edit history</h2>
      {edits.length === 0 ? (
        <p className="muted">No changes recorded yet.</p>
      ) : (
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Edit history table">
          <table className="data stack">
            <caption className="sr-only">The latest changes to the public pages</caption>
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col">Who</th>
                <th scope="col">Page</th>
                <th scope="col">What</th>
              </tr>
            </thead>
            <tbody>
              {edits.map((e) => (
                <tr key={e.id}>
                  <td data-label="When">{when(e.createdAt)}</td>
                  <td data-label="Who">{e.author}</td>
                  <td data-label="Page">{pageName(e.page)}</td>
                  <td data-label="What">{what(e)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
