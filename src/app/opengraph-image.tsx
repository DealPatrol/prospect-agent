import { ImageResponse } from "next/og";

import { brand } from "@/config/brand";

export const alt = `${brand.name}: ${brand.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#1c1915",
          color: "#f3efe4",
          padding: "72px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 16,
              background: "#c4512c",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            P
          </div>
          <div style={{ fontSize: 32, fontWeight: 650 }}>{brand.name}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 980 }}>
          <div style={{ fontSize: 64, lineHeight: 1.05, letterSpacing: -1.5 }}>{brand.tagline}</div>
          <div style={{ fontSize: 28, color: "#e7d7c4" }}>
            Public websites only. You hit send. LinkedIn stays logged out.
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
