/** The mark: an ink square, as on the front page and in the window rail. */
export function Logo({ large }: { large?: boolean }) {
  return (
    <svg className={large ? "mark large" : "mark"} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="1" y="1" width="22" height="22" rx="7" />
    </svg>
  );
}
