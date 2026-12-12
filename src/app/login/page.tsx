"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, UserCheck } from "lucide-react";

import { BrandMark } from "@/components/ui/brand-mark";
import { Button, Panel, TextField } from "@/components/ui/sunny";
import { APP_NAME } from "@/lib/brand";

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
    <div className="min-h-screen bg-page flex flex-col justify-center px-4 py-10">
      <div className="max-w-md w-full mx-auto space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-soft hover:text-ink"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Quay lại trang chủ
        </Link>

        <Panel className="space-y-6 p-6 sm:p-8">
          <div className="space-y-2">
            <BrandMark size={56} />
            <p className="text-sm font-semibold text-brand">{APP_NAME}</p>
            <h1 className="text-3xl font-bold heading-display text-ink">Đăng nhập giảng dạy</h1>
            <p className="text-sm text-ink-muted">Dành cho giáo viên và trợ giảng.</p>
          </div>

          {error && (
            <div role="alert" className="p-3 rounded-lg bg-danger-soft border border-danger-line text-xs font-medium text-danger-ink">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <TextField id="login-email" name="email" label="Email tài khoản" type="email" autoComplete="username" spellCheck={false} required value={email} onChange={(event) => setEmail(event.target.value)} />
            <TextField id="login-password" name="password" label="Mật khẩu" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} />
            <Button type="submit" disabled={loading} className="w-full" aria-busy={loading}>
              {loading ? "Đang đăng nhập…" : "Đăng nhập"}
            </Button>
          </form>

          {SHOW_DEMO_FILL && (
            <div className="pt-4 border-t border-line space-y-2.5">
              <div className="text-xs font-semibold text-ink-muted flex items-center gap-1.5">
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
                  className="p-2.5 rounded-lg border border-line bg-page hover:border-brand text-left transition cursor-pointer"
                >
                  <div className="text-xs font-semibold text-ink">Giáo viên (Admin)</div>
                  <div className="text-[11px] text-ink-muted">Toàn quyền + Học phí</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEmail("minh.ta@yle.vn");
                    setPassword("Assistant@123");
                  }}
                  className="p-2.5 rounded-lg border border-line bg-page hover:border-notice text-left transition cursor-pointer"
                >
                  <div className="text-xs font-semibold text-ink">Trợ giảng (TA)</div>
                  <div className="text-[11px] text-ink-muted">Điểm danh · Ẩn học phí</div>
                </button>
              </div>
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
