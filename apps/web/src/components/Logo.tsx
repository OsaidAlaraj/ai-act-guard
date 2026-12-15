/** The mark: an orange ring. */
export function Logo({ large }: { large?: boolean }) {
  return (
    <svg className={large ? "mark large" : "mark"} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
    </svg>
  );
}
