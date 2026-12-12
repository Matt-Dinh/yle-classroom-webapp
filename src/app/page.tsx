import React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  CalendarCheck,
  Gamepad2,
  Smartphone,
  BarChart3,
  ArrowRight,
  CheckCircle2,
  BookOpen,
  CreditCard,
  Lock,
} from "lucide-react";
import { listClasses } from "@/lib/db/repository";
import { YleLevelBadge } from "@/components/ui/badges";
import { MascotOwl } from "@/components/illustrations";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const classes = listClasses({ redactFinancials: true }).filter((c) => c.status === "active");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "YLE Classroom — Trợ lý số Lớp Tiếng Anh Cambridge Tiểu học",
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web, iOS, Android",
    inLanguage: "vi",
    description:
      "Hệ điều hành lớp học tiếng Anh tiểu học chuẩn Cambridge YLE (Starters · Movers · Flyers) kết nối Giáo viên, Học sinh và Phụ huynh.",
  };

  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#101828]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="bg-white border-b border-[#EAECF0] sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#4F46E5] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-sm font-bold heading-tight block">YLE Classroom</span>
              <span className="text-xs text-[#667085] block">Starters · Movers · Flyers</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {classes[0] && (
              <Link
                href={`/play/${classes[0].slug}`}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-[#D0D5DD] bg-white text-[#344054] hover:bg-[#F9FAFB] transition"
              >
                <Gamepad2 className="w-4 h-4 text-[#58CC02]" />
                Cổng Học sinh
              </Link>
            )}
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#4F46E5] text-white hover:bg-[#4338CA] transition shadow-u-xs"
            >
              Đăng nhập Giáo viên
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EEF2FF] border border-[#E0E7FF] text-xs font-semibold text-[#4338CA]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4F46E5]" />
              Trợ lý số Khép kín cho Lớp Tiếng Anh Tiểu học (6–11 tuổi)
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold heading-tight text-[#101828] leading-[1.18]">
              Một thao tác điểm danh — Tự động tính học phí VietQR, giao bài YLE và gửi báo cáo Zalo
            </h1>
            <p className="text-sm sm:text-base text-[#475467] vn-body max-w-2xl">
              Thiết kế theo nguyên tắc Single Source of Truth cho giáo viên dạy Cambridge YLE tại nhà:
              giảm ≥ 60% việc hành chính lặp lại, biến bài ôn 5–10 phút thành mini-game vui cho bé và minh bạch
              tiến độ 15 khiên theo thời gian thực cho phụ huynh.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-[#4F46E5] text-white hover:bg-[#4338CA] transition shadow-u-sm"
              >
                Vào không gian Giáo viên
                <ArrowRight className="w-4 h-4" />
              </Link>
              {classes[0] && (
                <Link
                  href={`/play/${classes[0].slug}`}
                  className="font-kid duo-btn duo-btn-green inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl text-base font-bold"
                >
                  <Gamepad2 className="w-5 h-5" />
                  Bé vào làm bài ôn
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#EAECF0] rounded-2xl p-5 shadow-u-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#EAECF0]">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
                3 Bề mặt tách quyền an toàn
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#027A48] bg-[#ECFDF3] px-2 py-0.5 rounded-full">
                <Lock className="w-3 h-3" />
                Bảo vệ dữ liệu trẻ em
              </span>
            </div>

            <div className="space-y-2.5">
              <Link
                href="/login"
                className="flex items-start gap-3 p-3 rounded-xl border border-[#EAECF0] hover:border-[#4F46E5] hover:bg-[#EEF2FF]/30 transition"
              >
                <span className="w-9 h-9 rounded-lg bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center shrink-0">
                  <CalendarCheck className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[#101828]">Giáo viên & Trợ giảng</div>
                  <div className="text-xs text-[#667085] mt-0.5">
                    Điểm danh ≤ 2 phút, Học phí VietQR, Dashboard 8 KPI & Xuất Excel 4 sheet.
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#667085] mt-1 shrink-0" />
              </Link>

              {classes[0] && (
                <Link
                  href={`/play/${classes[0].slug}`}
                  className="flex items-start gap-3 p-3 rounded-xl border-2 border-[#E5E5E5] hover:border-[#58CC02] transition"
                >
                  <div className="w-9 h-9 shrink-0">
                    <MascotOwl className="w-9 h-9" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-kid text-base font-bold text-[#3C3C3C]">Học sinh 6–11 tuổi</div>
                    <div className="text-xs text-[#667085]">
                      Chọn Avatar + nhập mã PIN 4 số riêng để chơi 4 mini-game & luyện nói YLE.
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#58CC02] mt-1 shrink-0" />
                </Link>
              )}

              <div className="flex items-start gap-3 p-3 rounded-xl border border-[#EAECF0] bg-[#F9FAFB]">
                <span className="w-9 h-9 rounded-lg bg-[#ECFDF3] text-[#027A48] flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[#101828]">Cổng Phụ huynh (Link riêng qua Zalo)</div>
                  <div className="text-xs text-[#667085] mt-0.5">
                    Mỗi gia đình nhận 1 link bảo mật riêng từ cô giáo (mở ngay không cần mật khẩu, không công khai trên trang chủ).
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold heading-tight text-[#101828]">
              Cổng luyện tập theo lớp đang mở
            </h2>
            <span className="text-xs text-[#667085]">Bé chạm đúng lớp để nhập PIN 4 số</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {classes.map((cls) => (
              <Link
                key={cls.id}
                href={`/play/${cls.slug}`}
                className="bg-white border border-[#EAECF0] rounded-xl p-4 shadow-u-xs hover:border-[#4F46E5] transition space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <YleLevelBadge level={cls.yleLevel} />
                  <span className="text-xs font-medium text-[#667085] tabular-nums">
                    {cls.studentCount ?? 0} học sinh
                  </span>
                </div>
                <div className="text-base font-bold text-[#101828]">{cls.name}</div>
                <div className="text-xs text-[#475467]">{cls.scheduleText}</div>
                <div className="pt-2 border-t border-[#EAECF0] flex items-center justify-between text-xs font-semibold text-[#4F46E5]">
                  <span>Vào Cổng Học sinh</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-bold heading-tight text-[#101828]">
            4 Trụ cột khép kín — Không nhập liệu 2 lần
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                code: "TC1",
                title: "Vận hành & Học phí VietQR",
                desc: "Điểm danh 1 chạm tự cập nhật quỹ nghỉ bù, tính học phí theo tháng/gói buổi và sinh mã VietQR nội bộ.",
                icon: CreditCard,
              },
              {
                code: "TC2",
                title: "Kho học liệu & Trình chiếu YLE",
                desc: "Cây giáo trình Starters–Movers–Flyers, trình chiếu Flashcard Anh-Anh, Vòng quay gọi tên & Thi thử 15 Khiên.",
                icon: BookOpen,
              },
              {
                code: "TC3",
                title: "Cổng Trẻ em & Zalo Phụ huynh",
                desc: "Mini-game 5–10 phút tích sao cho bé 6–11 tuổi, ghi âm Speaking ≤ 30s và link báo cáo Zero-Login gửi Zalo.",
                icon: Gamepad2,
              },
              {
                code: "TC4",
                title: "Dashboard 8 KPI & Backup",
                desc: "Đèn tín hiệu Xanh–Đỏ cảnh báo sớm bé nghỉ/quên từ, xuất Excel 4 sheet 1 chạm và phân quyền Trợ giảng an toàn.",
                icon: BarChart3,
              },
            ].map((p) => {
              const Icon = p.icon;
              return (
                <div key={p.code} className="bg-white border border-[#EAECF0] rounded-xl p-4 shadow-u-xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="w-8 h-8 rounded-lg bg-[#EEF2FF] text-[#4F46E5] flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-mono font-semibold text-[#667085]">{p.code}</span>
                  </div>
                  <h3 className="text-sm font-bold text-[#101828]">{p.title}</h3>
                  <p className="text-xs text-[#475467] vn-body">{p.desc}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#EAECF0] bg-white py-5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#667085]">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#12B76A]" />
            YLE Classroom System · Chuẩn Cambridge Pre A1 Starters · A1 Movers · A2 Flyers
          </span>
          <span>Offline-ready PWA · Local SQLite + Supabase RLS Migration</span>
        </div>
      </footer>
    </div>
  );
}
