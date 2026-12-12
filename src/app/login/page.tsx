"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShieldCheck, ArrowLeft, Lock, Mail, UserCheck } from "lucide-react";

const SHOW_DEMO_FILL =
  process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Đăng nhập thất bại");
        return;
      }
      router.push("/today");
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex flex-col justify-center px-4 py-10">
      <div className="max-w-md w-full mx-auto space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475467] hover:text-[#101828]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Quay lại trang chủ
        </Link>

        <div className="bg-white border border-[#EAECF0] rounded-2xl p-6 sm:p-8 shadow-u-sm space-y-6">
          <div className="space-y-2">
            <div className="w-11 h-11 rounded-xl bg-[#4F46E5] flex items-center justify-center">
              <ShieldCheck className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold heading-tight text-[#101828]">
              Đăng nhập Không gian Giảng dạy
            </h1>
            <p className="text-xs text-[#667085] vn-body">
              Hỗ trợ phân quyền Giáo viên (toàn quyền) và Trợ giảng (điểm danh & cộng sao, ẩn hoàn toàn học phí).
            </p>
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-lg bg-[#FEF3F2] border border-[#FECDCA] text-xs font-medium text-[#B42318]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-xs font-semibold text-[#344054]">
                Email tài khoản
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email"
                  type="email"
                  autoComplete="email"
                  placeholder="lan.teacher@yle.vn"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5]"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-xs font-semibold text-[#344054]">
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu..."
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-lg border border-[#D0D5DD] text-sm focus:outline-none focus:ring-2 focus:ring-[#4F46E5]/20 focus:border-[#4F46E5]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold bg-[#4F46E5] text-white hover:bg-[#4338CA] disabled:opacity-60 transition shadow-u-xs cursor-pointer"
            >
              {loading ? "Đang xác thực..." : "Đăng nhập"}
            </button>
          </form>

          {SHOW_DEMO_FILL && (
            <div className="pt-4 border-t border-[#EAECF0] space-y-2.5">
              <div className="text-xs font-semibold text-[#667085] flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5" />
                Chọn nhanh tài khoản dùng thử (chỉ hiện ở môi trường dev):
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmail("lan.teacher@yle.vn");
                    setPassword("Teacher@123");
                  }}
                  className="p-2.5 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] hover:border-[#4F46E5] text-left transition cursor-pointer"
                >
                  <div className="text-xs font-semibold text-[#101828]">Giáo viên (Admin)</div>
                  <div className="text-[11px] text-[#667085]">Toàn quyền + Học phí</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail("minh.ta@yle.vn");
                    setPassword("Assistant@123");
                  }}
                  className="p-2.5 rounded-lg border border-[#EAECF0] bg-[#F9FAFB] hover:border-[#F79009] text-left transition cursor-pointer"
                >
                  <div className="text-xs font-semibold text-[#101828]">Trợ giảng (TA)</div>
                  <div className="text-[11px] text-[#667085]">Điểm danh · Ẩn học phí</div>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
