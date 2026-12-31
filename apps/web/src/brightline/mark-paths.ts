// The ring mark as plain arcs (the same two as the header logo), for the pictures drawn on the
// server where the page's own SVG is not available: the app icon and the link preview.
const arc = (x1: number, y1: number, x2: number, y2: number, big = false) =>
  `M${x1} ${y1}A19 19 0 ${big ? 1 : 0} 1 ${x2} ${y2}`;
export const MARK_ARCS = {
  ring: arc(42.91, 25.8, 22.2, 5.09, true),
  lit: arc(25.8, 5.09, 42.91, 22.2),
} as const;
export const MARK_ORANGE = "#FB923C";
export const MARK_NIGHT = "#0A0A0A";
