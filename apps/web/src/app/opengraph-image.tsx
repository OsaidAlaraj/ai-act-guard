import { PRODUCT_NAME } from "../lib/brand";
import { ImageResponse } from "next/og";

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
        background: "#1e2030",
        color: "#ffffff",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
        <div
          style={{
            width: 150,
            height: 150,
            borderRadius: 40,
            background: "#b8481f",
          }}
        />
        <div style={{ fontSize: 170, letterSpacing: -4 }}>{PRODUCT_NAME}</div>
      </div>
      <div style={{ marginTop: 48, fontSize: 44, color: "#d9d9e2" }}>
        Which EU AI Act rules apply to your AI tool
      </div>
    </div>,
    size,
  );
}
