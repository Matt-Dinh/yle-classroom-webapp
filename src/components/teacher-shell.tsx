"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarCheck,
  Users,
  BookOpen,
  CreditCard,
  Award,
  BarChart3,
  Settings,
  LogOut,
  ShieldCheck,
  Gamepad2,
} from "lucide-react";
import type { StaffSession } from "@/lib/auth";

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  teacherOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/today", label: "Hôm nay & Điểm danh", shortLabel: "Hôm nay", icon: CalendarCheck },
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
  const mobileBarItems = visibleItems.slice(0, 4);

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
    <div className="min-h-screen bg-[#F9FAFB] text-[#101828] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-[#EAECF0]">
        <div className="px-5 py-5 border-b border-[#EAECF0] flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#4F46E5] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold heading-tight truncate text-[#101828]">{schoolName}</div>
            <div className="text-xs text-[#667085] truncate">Cambridge YLE System</div>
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
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  active
                    ? "bg-[#EEF2FF] text-[#4338CA] font-semibold"
                    : "text-[#475467] hover:bg-[#F9FAFB] hover:text-[#101828]"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? "text-[#4F46E5]" : "text-[#667085]"}`} />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}

          {firstClassSlug && (
            <div className="pt-4 mt-4 border-t border-[#EAECF0]">
              <Link
                href={`/play/${firstClassSlug}`}
                className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#475467] hover:bg-[#F9FAFB] hover:text-[#101828] transition"
              >
                <Gamepad2 className="w-4 h-4 text-[#58CC02]" />
                <span>Mở Cổng Học sinh</span>
              </Link>
            </div>
          )}
        </nav>

        <div className="p-3 border-t border-[#EAECF0] space-y-2">
          <div className="px-2.5 py-2 rounded-lg bg-[#F9FAFB] border border-[#EAECF0]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#101828] truncate">{session.fullName}</span>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                  session.role === "teacher"
                    ? "bg-[#EEF2FF] text-[#4338CA]"
                    : "bg-[#FFFAEB] text-[#B54708]"
                }`}
              >
                {session.role === "teacher" ? "Giáo viên" : "Trợ giảng"}
              </span>
            </div>
            <div className="text-xs text-[#667085] truncate mt-0.5">{session.email}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold text-[#475467] hover:bg-[#FEF3F2] hover:text-[#B42318] transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Mobile Top Header — Accessible 44px touch targets + /exams link */}
      <header className="no-print lg:hidden sticky top-0 z-30 bg-white border-b border-[#EAECF0] px-3 py-2 flex items-center justify-between gap-2">
        <Link href="/today" className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#4F46E5] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4 text-white" />
          </div>
          <span className="text-sm font-bold heading-tight truncate">{schoolName}</span>
        </Link>
        <div className="flex items-center gap-1">
          <Link
            href="/exams"
            className="min-w-11 min-h-11 rounded-lg border border-[#EAECF0] text-[#475467] flex items-center justify-center"
            aria-label="Thi thử 15 Khiên"
          >
            <Award className="w-4 h-4" />
          </Link>
          <Link
            href="/dashboard"
            className="min-w-11 min-h-11 rounded-lg border border-[#EAECF0] text-[#475467] flex items-center justify-center"
            aria-label="Dashboard 8 KPI"
          >
            <BarChart3 className="w-4 h-4" />
          </Link>
          {session.role === "teacher" && (
            <Link
              href="/settings"
              className="min-w-11 min-h-11 rounded-lg border border-[#EAECF0] text-[#475467] flex items-center justify-center"
              aria-label="Cài đặt"
            >
              <Settings className="w-4 h-4" />
            </Link>
          )}
          <button
            type="button"
            onClick={handleLogout}
            className="min-w-11 min-h-11 rounded-lg border border-[#EAECF0] text-[#475467] flex items-center justify-center cursor-pointer"
            aria-label="Đăng xuất"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content Area (print-clean: removes sidebar offset on print) */}
      <main className="flex-1 lg:pl-64 pb-20 lg:pb-8 print:pl-0 print:pb-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">{children}</div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#EAECF0] grid grid-cols-4 px-1 py-1.5"
        aria-label="Thanh điều hướng nhanh di động"
      >
        {mobileBarItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 py-1.5 rounded-lg text-xs font-medium ${
                active ? "text-[#4F46E5] font-semibold bg-[#EEF2FF]/60" : "text-[#667085]"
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
