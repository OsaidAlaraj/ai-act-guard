const PATHS = {
  home: "M3 9.5L10 3l7 6.5V16a1 1 0 0 1-1 1h-3.5v-5h-5v5H4a1 1 0 0 1-1-1z",
  doc: "M5 2.5h7l3.5 3.5v11a1 1 0 0 1-1 1h-9.5a1 1 0 0 1-1-1v-13.5a1 1 0 0 1 1-1z M12 2.5v3.5h3.5 M7 10h6 M7 13h6",
  list: "M7 5h9 M7 10h9 M7 15h9 M3.5 5h.01 M3.5 10h.01 M3.5 15h.01",
  users:
    "M5 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M2.5 16c.5-3 2.7-4.5 5.5-4.5s5 1.5 5.5 4.5 M14 4.5a2.8 2.8 0 0 1 0 5 M15 11.8c1.6.6 2.5 2 2.8 4",
  download: "M10 3v10 M6 9.5l4 4 4-4 M4 16h12",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path
        d={PATHS[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
