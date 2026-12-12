import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { APP_LOGO, APP_NAME } from "@/lib/brand";

export const alt = `${APP_NAME} · Tiếng Anh Cambridge YLE`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const logo = await readFile(join(process.cwd(), "public", APP_LOGO.slice(1)));
  const logoUrl = `data:image/png;base64,${logo.toString("base64")}`;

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
          background: "#f7f9f1",
          color: "#24331b",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          {/* ImageResponse needs a standard img with inline styles. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoUrl} alt="" width={88} height={88} style={{ borderRadius: "44px" }} />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "24px", fontWeight: 700 }}>{APP_NAME}</span>
            <span style={{ fontSize: "16px", color: "#52674a" }}>
              Pre A1 Starters · A1 Movers · A2 Flyers
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "960px" }}>
          <div style={{ fontSize: "52px", fontWeight: 700, lineHeight: 1.15, letterSpacing: "-0.02em" }}>
            Học tiếng Anh Cambridge YLE cùng Miss Trang
          </div>
          <div style={{ fontSize: "24px", color: "#425539", lineHeight: 1.45 }}>
            Trò chơi ôn bài · Điểm danh · Tiến độ 15 khiên dành cho phụ huynh
          </div>
        </div>

        <div style={{ display: "flex", gap: "16px" }}>
          <div style={{ padding: "10px 20px", borderRadius: "999px", background: "#e8f4e9", color: "#175b42", fontSize: "18px", fontWeight: 600 }}>
            Pre A1 Starters
          </div>
          <div style={{ padding: "10px 20px", borderRadius: "999px", background: "#e2f1f5", color: "#194c62", fontSize: "18px", fontWeight: 600 }}>
            A1 Movers
          </div>
          <div style={{ padding: "10px 20px", borderRadius: "999px", background: "#f1eaf6", color: "#62447d", fontSize: "18px", fontWeight: 600 }}>
            A2 Flyers
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
