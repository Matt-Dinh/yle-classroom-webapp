import type { Metadata, Viewport } from "next";
import "@fontsource-variable/baloo-2";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import { PwaRegister } from "@/components/pwa-register";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  robots: demoMode ? { index: false, follow: false } : undefined,
  title: {
    default: "YLE Classroom — Trợ lý số Lớp Tiếng Anh Cambridge Tiểu học",
    template: "%s · YLE Classroom",
  },
  description:
    "Web App khép kín hỗ trợ giảng dạy và quản lý lớp tiếng Anh tiểu học chuẩn Cambridge YLE (Pre A1 Starters · A1 Movers · A2 Flyers): Điểm danh 1 chạm, Học phí VietQR, Mini-game cho bé và Phiếu 15 Khiên gửi phụ huynh qua Zalo.",
  alternates: {
    canonical: "./",
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    url: "./",
    title: "YLE Classroom — Trợ lý số Lớp Tiếng Anh Cambridge YLE",
    description:
      "Hệ điều hành lớp học tiếng Anh tiểu học kết nối Giáo viên, Học sinh 6–11 tuổi và Phụ huynh trên một nguồn dữ liệu duy nhất.",
    type: "website",
    locale: "vi_VN",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#4F46E5",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body className="min-h-screen bg-[#F9FAFB] text-[#101828] antialiased">
        {demoMode && (
          <div className="bg-[#EEF2FF] px-4 py-2 text-center text-sm font-medium text-[#3730A3]">
            Bản dùng thử công khai · Dữ liệu mẫu dùng chung · Vui lòng không nhập thông tin thật
          </div>
        )}
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
