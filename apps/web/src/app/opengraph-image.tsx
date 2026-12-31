import { PRODUCT_NAME } from "../lib/brand";
import { ImageResponse } from "next/og";
import { MARK_ARCS, MARK_NIGHT, MARK_ORANGE } from "../brightline/mark-paths";

export const alt = `${PRODUCT_NAME}: which EU AI Act rules apply to your AI tool`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The picture a chat app shows beside a link to the site. */
export default function PreviewImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        background: MARK_NIGHT,
        color: "#ffffff",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
        <svg width="170" height="170" viewBox="-5 -5 58 58">
          <path d={MARK_ARCS.ring} fill="none" stroke="#fff" strokeWidth="6.4" />
          <path d={MARK_ARCS.lit} fill="none" stroke={MARK_ORANGE} strokeWidth="6.4" />
        </svg>
        <div style={{ fontSize: 170, letterSpacing: -4 }}>{PRODUCT_NAME}</div>
      </div>
      <div style={{ marginTop: 48, fontSize: 44, color: "#d9d9e2" }}>
        Which EU AI Act rules apply to your AI tool
      </div>
    </div>,
    size,
  );
}
