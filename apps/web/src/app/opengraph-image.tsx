import { ImageResponse } from "next/og";

export const alt = "Keel: which EU AI Act rules apply to your AI tool";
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
        background: "#161513",
        color: "#f3f3f1",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
        <div
          style={{
            width: 150,
            height: 150,
            borderRadius: 150,
            border: "45px solid #ff4f23",
          }}
        />
        <div style={{ fontSize: 170, letterSpacing: -4 }}>Keel</div>
      </div>
      <div style={{ marginTop: 48, fontSize: 44, color: "#d8d6cf" }}>
        Which EU AI Act rules apply to your AI tool
      </div>
    </div>,
    size,
  );
}
