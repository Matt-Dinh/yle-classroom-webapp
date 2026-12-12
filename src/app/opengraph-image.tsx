import { ImageResponse } from "next/og";

export const alt = "YLE Classroom — Trợ lý số Lớp Tiếng Anh Cambridge Tiểu học";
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
          background: "#F9FAFB",
          color: "#101828",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "56px",
              height: "56px",
              borderRadius: "16px",
              background: "#4F46E5",
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "28px",
              fontWeight: 700,
            }}
          >
            Y
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "24px", fontWeight: 700 }}>YLE Classroom</span>
            <span style={{ fontSize: "16px", color: "#667085" }}>
              Pre A1 Starters · A1 Movers · A2 Flyers
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div style={{ fontSize: "52px", fontWeight: 700, lineHeight: 1.15, letterSpacing: "-0.02em" }}>
            Trợ lý số Khép kín cho Lớp Tiếng Anh Tiểu học Cambridge YLE
          </div>
          <div style={{ fontSize: "24px", color: "#475467", lineHeight: 1.45 }}>
            Điểm danh 1 chạm · Học phí VietQR · Mini-game cho bé 6–11 tuổi · Phiếu 15 Khiên gửi Zalo
          </div>
        </div>

        <div style={{ display: "flex", gap: "16px" }}>
          <div style={{ padding: "10px 20px", borderRadius: "999px", background: "#ECFDF5", color: "#065F46", fontSize: "18px", fontWeight: 600 }}>
            Pre A1 Starters
          </div>
          <div style={{ padding: "10px 20px", borderRadius: "999px", background: "#F0F9FF", color: "#075985", fontSize: "18px", fontWeight: 600 }}>
            A1 Movers
          </div>
          <div style={{ padding: "10px 20px", borderRadius: "999px", background: "#F5F3FF", color: "#5B21B6", fontSize: "18px", fontWeight: 600 }}>
            A2 Flyers
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
