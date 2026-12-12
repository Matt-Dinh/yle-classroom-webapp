import type { Metadata, Viewport } from "next";
import { Baloo_2, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { PwaRegister } from "@/components/pwa-register";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const baloo2 = Baloo_2({
  subsets: ["latin", "vietnamese"],
  weight: ["600", "700"],
  variable: "--font-baloo2",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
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
    <html
      lang="vi"
      className={`${plusJakarta.variable} ${baloo2.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#F9FAFB] text-[#101828] antialiased">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
