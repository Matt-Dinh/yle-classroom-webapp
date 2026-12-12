import React from "react";
import Link from "next/link";
import {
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
import { BrandMark } from "@/components/ui/brand-mark";
import { ButtonLink, Panel } from "@/components/ui/sunny";
import { APP_NAME } from "@/lib/brand";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const classes = listClasses({ redactFinancials: true }).filter((c) => c.status === "active");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: APP_NAME,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web, iOS, Android",
    inLanguage: "vi",
    description:
      "Hệ điều hành lớp học tiếng Anh tiểu học chuẩn Cambridge YLE (Starters · Movers · Flyers) kết nối Giáo viên, Học sinh và Phụ huynh.",
  };

  return (
    <div className="min-h-screen bg-page text-ink">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <header className="bg-surface border-b border-line sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark />
            <div>
              <span className="text-base font-bold heading-display block leading-tight sm:text-xl">{APP_NAME}</span>
              <span className="hidden text-xs text-ink-muted sm:block">Starters · Movers · Flyers</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {classes[0] && (
              <Link
                href={`/play/${classes[0].slug}`}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-line-strong bg-surface text-ink-strong hover:bg-page transition"
              >
                <Gamepad2 className="w-4 h-4 text-brand" />
                Cổng Học sinh
              </Link>
            )}
            <ButtonLink href="/login" tone="secondary" className="shrink-0">Đăng nhập</ButtonLink>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
        <section className="grid items-stretch gap-5 lg:grid-cols-[1.45fr_1fr]">
          <div className="grid content-center gap-4 rounded-[2rem_2rem_2rem_0.75rem] border border-brand-line bg-brand-soft px-5 py-7 text-ink sm:p-8 lg:p-10">
            <div className="flex items-center gap-3">
              <BrandMark size={72} className="ring-reward/40" />
              <p className="text-sm font-bold text-brand">Cambridge YLE · 6–11 tuổi</p>
            </div>
            <h1 className="max-w-[14ch] text-[2.65rem] font-bold heading-display leading-[0.98] sm:text-6xl">
              Học tiếng Anh cùng Miss Trang
            </h1>
            <p className="max-w-[46ch] text-sm leading-relaxed text-ink-soft sm:text-base">
              Con ôn từ vựng qua trò chơi. Ba mẹ xem tiến độ từ link lớp. Giáo viên quản lý buổi học và giao bài ở cùng một nơi.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {classes[0] && (
                <ButtonLink href="#lop-hoc">
                  <Gamepad2 className="size-5" aria-hidden="true" />
                  Chọn lớp để ôn bài
                </ButtonLink>
              )}
              <ButtonLink href="/login" tone="secondary">Vào trang giáo viên</ButtonLink>
            </div>
          </div>

          <Panel className="space-y-4 p-5 sm:p-6">
            <div className="flex items-center justify-between pb-3 border-b border-line">
              <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Vào lớp học
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-good-ink bg-good-soft px-2 py-0.5 rounded-full">
                <Lock className="w-3 h-3" />
                Bảo vệ dữ liệu trẻ em
              </span>
            </div>

            <div className="space-y-2.5">
              <Link
                href="/login"
                className="flex items-start gap-3 p-3 rounded-xl border border-line hover:border-brand hover:bg-brand-soft/30 transition"
              >
                <span className="w-9 h-9 rounded-lg bg-brand-soft text-brand flex items-center justify-center shrink-0">
                  <CalendarCheck className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-ink">Giáo viên & Trợ giảng</div>
                  <div className="text-xs text-ink-muted mt-0.5">
                    Điểm danh ≤ 2 phút, Học phí VietQR, Dashboard 8 KPI & Xuất Excel 4 sheet.
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-ink-muted mt-1 shrink-0" />
              </Link>

              {classes[0] && (
                <Link
                  href={`/play/${classes[0].slug}`}
                  className="flex items-start gap-3 p-3 rounded-xl border-2 border-line hover:border-brand transition"
                >
                  <BrandMark size={36} />
                  <div className="min-w-0 flex-1">
                    <div className="font-kid text-base font-bold text-ink">Học sinh 6–11 tuổi</div>
                    <div className="text-xs text-ink-muted">
                      Chọn Avatar + nhập mã PIN 4 số riêng để chơi 4 mini-game & luyện nói YLE.
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-brand mt-1 shrink-0" />
                </Link>
              )}

              <div className="flex items-start gap-3 p-3 rounded-xl border border-line bg-page">
                <span className="w-9 h-9 rounded-lg bg-good-soft text-good-ink flex items-center justify-center shrink-0">
                  <Smartphone className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-ink">Cổng Phụ huynh (Link riêng qua Zalo)</div>
                  <div className="text-xs text-ink-muted mt-0.5">
                    Mỗi gia đình nhận 1 link bảo mật riêng từ cô giáo (mở ngay không cần mật khẩu, không công khai trên trang chủ).
                  </div>
                </div>
              </div>
            </div>
          </Panel>
        </section>

        <section id="lop-hoc" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold heading-display text-ink">
              Cổng luyện tập theo lớp đang mở
            </h2>
            <span className="text-xs text-ink-muted">Bé chạm đúng lớp để nhập PIN 4 số</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {classes.map((cls) => (
              <Link
                key={cls.id}
                href={`/play/${cls.slug}`}
                className="bg-surface border border-line rounded-xl p-4 shadow-paper hover:border-brand transition space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <YleLevelBadge level={cls.yleLevel} />
                  <span className="text-xs font-medium text-ink-muted tabular-nums">
                    {cls.studentCount ?? 0} học sinh
                  </span>
                </div>
                <div className="text-base font-bold text-ink">{cls.name}</div>
                <div className="text-xs text-ink-soft">{cls.scheduleText}</div>
                <div className="pt-2 border-t border-line flex items-center justify-between text-xs font-semibold text-brand">
                  <span>Vào Cổng Học sinh</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            ))}
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-bold heading-display text-ink">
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
                <div key={p.code} className="bg-surface border border-line rounded-xl p-4 shadow-paper space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="w-8 h-8 rounded-lg bg-brand-soft text-brand flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-mono font-semibold text-ink-muted">{p.code}</span>
                  </div>
                  <h3 className="text-sm font-bold text-ink">{p.title}</h3>
                  <p className="text-xs text-ink-soft vn-body">{p.desc}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-surface py-5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-ink-muted">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-good" />
            {APP_NAME} · Pre A1 Starters · A1 Movers · A2 Flyers
          </span>
          <span>Offline-ready PWA · Local SQLite + Supabase RLS Migration</span>
        </div>
      </footer>
    </div>
  );
}
