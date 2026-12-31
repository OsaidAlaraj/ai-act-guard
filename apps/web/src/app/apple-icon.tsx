import { ImageResponse } from "next/og";
import { MARK_ARCS, MARK_NIGHT, MARK_ORANGE } from "../brightline/mark-paths";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** The icon on an iPhone home screen: the ring on night, full square (the phone rounds it). */
export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: MARK_NIGHT }}>
      <svg width="180" height="180" viewBox="-5 -5 58 58">
        <path d={MARK_ARCS.ring} fill="none" stroke="#fff" strokeWidth="6.4" />
        <path d={MARK_ARCS.lit} fill="none" stroke={MARK_ORANGE} strokeWidth="6.4" />
      </svg>
    </div>,
    size,
  );
}
