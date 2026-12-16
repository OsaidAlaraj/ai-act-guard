/** Shown while a console page is being fetched. */
export default function Loading() {
  return (
    <div className="expert" role="status" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className="skeleton" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}
