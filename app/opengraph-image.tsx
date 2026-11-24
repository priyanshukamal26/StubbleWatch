// SYLLABUS: Metadata API -> Generated Open Graph Image using next/og ImageResponse (Next.js Unit V)
import { ImageResponse } from "next/og";

export const alt = "StubbleWatch — Satellite Crop Residue Burning Dashboard";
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
          padding: "64px",
          backgroundColor: "#F8FAFA",
          color: "#0F172A",
          borderTop: "14px solid #1F7A74",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "6px",
              backgroundColor: "#1F7A74",
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
              fontWeight: 700,
            }}
          >
            SW
          </div>
          <span style={{ fontSize: "34px", fontWeight: 700 }}>StubbleWatch</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: "22px", fontWeight: 700, color: "#1F7A74", textTransform: "uppercase" }}>
            Crop Residue Fire Monitoring &amp; Incident Workflow
          </div>
          <div style={{ fontSize: "54px", fontWeight: 800, lineHeight: 1.15 }}>
            Turning satellite fire alerts into clear district action.
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "22px", color: "#475569" }}>
          <span>Survey of India Sovereign Clip</span>
          <span>NASA FIRMS VIIRS &amp; MODIS</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
