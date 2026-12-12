import type { Metadata, Viewport } from "next";
import "@fontsource-variable/baloo-2";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";
import { PwaRegister } from "@/components/pwa-register";
import { APP_LOGO, APP_NAME } from "@/lib/brand";

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  robots: demoMode ? { index: false, follow: false } : undefined,
  title: {
    default: `${APP_NAME} · Tiếng Anh Cambridge YLE`,
    template: `%s · ${APP_NAME}`,
  },
  description:
    "Web App khép kín hỗ trợ giảng dạy và quản lý lớp tiếng Anh tiểu học chuẩn Cambridge YLE (Pre A1 Starters · A1 Movers · A2 Flyers): Điểm danh 1 chạm, Học phí VietQR, Mini-game cho bé và Phiếu 15 Khiên gửi phụ huynh qua Zalo.",
  alternates: {
    canonical: "./",
  },
  manifest: "/manifest.webmanifest",
  icons: { icon: APP_LOGO, apple: APP_LOGO },
  openGraph: {
    url: "./",
    title: `${APP_NAME} · Tiếng Anh Cambridge YLE`,
    description:
      "Hệ điều hành lớp học tiếng Anh tiểu học kết nối Giáo viên, Học sinh 6–11 tuổi và Phụ huynh trên một nguồn dữ liệu duy nhất.",
    type: "website",
    locale: "vi_VN",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f7f9f1",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // Browser extensions such as eJOY can add classes to <html> before hydration.
    <html lang="vi" suppressHydrationWarning>
      <body className="min-h-dvh bg-page text-ink antialiased">
        {demoMode && (
          <div className="bg-brand-soft px-4 py-2 text-center text-sm font-medium text-brand-hover">
            Bản dùng thử công khai · Dữ liệu mẫu dùng chung · Vui lòng không nhập thông tin thật
          </div>
        )}
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
