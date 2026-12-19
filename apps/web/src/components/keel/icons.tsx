const PATHS = {
  home: "M3 9.5L10 3l7 6.5V16a1 1 0 0 1-1 1h-3.5v-5h-5v5H4a1 1 0 0 1-1-1z",
  doc: "M5 2.5h7l3.5 3.5v11a1 1 0 0 1-1 1h-9.5a1 1 0 0 1-1-1v-13.5a1 1 0 0 1 1-1z M12 2.5v3.5h3.5 M7 10h6 M7 13h6",
  list: "M7 5h9 M7 10h9 M7 15h9 M3.5 5h.01 M3.5 10h.01 M3.5 15h.01",
  users:
    "M5 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0 M2.5 16c.5-3 2.7-4.5 5.5-4.5s5 1.5 5.5 4.5 M14 4.5a2.8 2.8 0 0 1 0 5 M15 11.8c1.6.6 2.5 2 2.8 4",
  download: "M10 3v10 M6 9.5l4 4 4-4 M4 16h12",
  inbox: "M3 11.5l2-6.5h10l2 6.5v4a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z M3 11.5h4l1 2h4l1-2h4",
  globe:
    "M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0 M3 10h14 M10 3c2 2 3 4.4 3 7s-1 5-3 7c-2-2-3-4.4-3-7s1-5 3-7",
  flask: "M8 3h4 M9 3v5l-4.5 7.2a1 1 0 0 0 .9 1.5h9.2a1 1 0 0 0 .9-1.5L11 8V3 M6.5 12.5h7",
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
