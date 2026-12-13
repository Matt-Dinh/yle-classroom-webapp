"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarCheck,
  CalendarDays,
  Users,
  BookOpen,
  CreditCard,
  Award,
  BarChart3,
  Settings,
  LogOut,
  Gamepad2,
} from "lucide-react";
import type { StaffSession } from "@/lib/auth";
import { BrandMark } from "@/components/ui/brand-mark";
import { APP_NAME } from "@/lib/brand";

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  teacherOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/today", label: "Hôm nay & Điểm danh", shortLabel: "Hôm nay", icon: CalendarCheck },
  { href: "/schedule", label: "Lịch học", shortLabel: "Lịch học", icon: CalendarDays },
  { href: "/classes", label: "Lớp học & Học sinh", shortLabel: "Lớp học", icon: Users },
  { href: "/library", label: "Kho Học liệu YLE", shortLabel: "Học liệu", icon: BookOpen },
  { href: "/tuition", label: "Học phí & VietQR", shortLabel: "Học phí", icon: CreditCard, teacherOnly: true },
  { href: "/exams", label: "Thi thử 15 Khiên", shortLabel: "Thi thử", icon: Award },
  { href: "/dashboard", label: "Dashboard 8 KPI", shortLabel: "Dashboard", icon: BarChart3 },
  { href: "/settings", label: "Cài đặt & Backup", shortLabel: "Cài đặt", icon: Settings, teacherOnly: true },
];

export function TeacherShell({
  session,
  schoolName,
  firstClassSlug,
  children,
}: {
  session: StaffSession;
  schoolName: string;
  firstClassSlug: string | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const visibleItems = NAV_ITEMS.filter((item) => !(item.teacherOnly && session.role !== "teacher"));
  const mobileBarItems = visibleItems.filter((item) => ["/today", "/schedule", "/classes", "/library", "/tuition"].includes(item.href));

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    if (typeof window !== "undefined" && "caches" in window) {
      const keys = await window.caches.keys();
      await Promise.all(keys.map((k) => window.caches.delete(k)));
    }
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="min-h-dvh bg-page text-ink flex flex-col lg:flex-row">
      <a href="#teacher-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-surface focus:p-3">
        Đến nội dung chính
      </a>
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-surface border-r border-line">
        <div className="px-5 py-5 border-b border-line flex items-center gap-3">
          <BrandMark size={44} />
          <div className="min-w-0">
            <div className="text-lg font-bold heading-display leading-tight text-ink">{APP_NAME}</div>
            <div className="text-xs text-ink-muted truncate">{schoolName === APP_NAME ? "Cambridge YLE" : schoolName}</div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Điều hướng chính">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  active
                    ? "bg-brand-soft text-brand-hover font-bold ring-1 ring-inset ring-brand-line"
                    : "text-ink-soft hover:bg-page hover:text-ink"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? "text-brand" : "text-ink-muted"}`} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}

          {firstClassSlug && (
            <div className="pt-4 mt-4 border-t border-line">
              <Link
                href={`/play/${firstClassSlug}`}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-ink-soft hover:bg-page hover:text-ink transition"
              >
                <Gamepad2 className="w-4 h-4 text-brand" />
                <span>Mở Cổng Học sinh</span>
              </Link>
            </div>
          )}
        </nav>

        <div className="p-3 border-t border-line space-y-2">
          <div className="px-2.5 py-2 rounded-lg bg-page border border-line">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-ink truncate">{session.fullName}</span>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                  session.role === "teacher"
                    ? "bg-brand-soft text-brand-hover"
                    : "bg-notice-soft text-notice-ink"
                }`}
              >
                {session.role === "teacher" ? "Giáo viên" : "Trợ giảng"}
              </span>
            </div>
            <div className="text-xs text-ink-muted truncate mt-0.5">{session.email}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold text-ink-soft hover:bg-danger-soft hover:text-danger-ink transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Mobile Top Header — Accessible 44px touch targets + /exams link */}
      <header className="no-print lg:hidden sticky top-0 z-30 bg-surface border-b border-line px-3 py-2 flex items-center justify-between gap-2">
        <Link href="/today" className="flex items-center gap-2 min-w-0">
          <BrandMark size={36} />
          <span className="text-sm font-bold heading-display leading-tight">{APP_NAME}</span>
        </Link>
        <div className="flex items-center gap-1">
          <Link
            href="/exams"
            className="min-w-11 min-h-11 rounded-lg border border-line text-ink-soft flex items-center justify-center"
            aria-label="Thi thử 15 Khiên"
          >
            <Award className="w-4 h-4" />
          </Link>
          <Link
            href="/dashboard"
            className="min-w-11 min-h-11 rounded-lg border border-line text-ink-soft flex items-center justify-center"
            aria-label="Dashboard 8 KPI"
          >
            <BarChart3 className="w-4 h-4" />
          </Link>
          {session.role === "teacher" && (
            <Link
              href="/settings"
              className="min-w-11 min-h-11 rounded-lg border border-line text-ink-soft flex items-center justify-center"
              aria-label="Cài đặt"
            >
              <Settings className="w-4 h-4" />
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="min-w-11 min-h-11 rounded-lg border border-line text-ink-soft flex items-center justify-center cursor-pointer"
            aria-label="Đăng xuất"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area (print-clean: removes sidebar offset on print) */}
      <main id="teacher-content" tabIndex={-1} className="min-w-0 flex-1 lg:pl-64 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-8 print:pl-0 print:pb-0">
        <div className="p-3 sm:p-4">{children}</div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        className={`no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-line grid ${session.role === "teacher" ? "grid-cols-5" : "grid-cols-4"} px-1 pt-1.5 pb-[calc(.375rem+env(safe-area-inset-bottom))]`}
        aria-label="Thanh điều hướng nhanh di động"
      >
        {mobileBarItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 flex-col items-center justify-center gap-0.5 py-1.5 rounded-lg text-xs font-medium ${
                active ? "text-brand-hover font-bold bg-brand-soft" : "text-ink-muted"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
