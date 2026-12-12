"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, RefreshCw, Plus, Minus } from "lucide-react";

export function StudentProfileActions({
  studentId,
  initialToken,
  initialMakeup,
  appOrigin,
  isTeacher,
}: {
  studentId: string;
  initialToken: string;
  initialMakeup: number;
  appOrigin: string;
  isTeacher: boolean;
}) {
  const router = useRouter();
  const [token, setToken] = useState(initialToken);
  const [makeup, setMakeup] = useState(initialMakeup);
  const [msg, setMsg] = useState<string | null>(null);

  const parentUrl = `${appOrigin}/p/${token}`;

  function notify(text: string) {
    setMsg(text);
    setTimeout(() => setMsg((p) => (p === text ? null : p)), 2800);
  }

  async function handleRotate() {
    const res = await fetch("/api/students", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId, action: "rotate_token" }),
    });
    const data = await res.json();
    if (res.ok && data.parentToken) {
      setToken(data.parentToken);
      notify("Đã tạo link Phụ huynh mới và thu hồi link cũ!");
      router.refresh();
    }
  }

  async function handleMakeup(delta: number) {
    const res = await fetch("/api/students", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId, action: "adjust_makeup", makeupDelta: delta }),
    });
    const data = await res.json();
    if (res.ok) {
      setMakeup(data.makeupCredits);
      notify(`Đã cập nhật quỹ học bù còn ${data.makeupCredits} buổi`);
      router.refresh();
    }
  }

  return (
    <div className="space-y-3">
      {msg && (
        <div className="p-2.5 rounded-lg bg-[#ECFDF3] text-[#027A48] text-xs font-medium">{msg}</div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#F9FAFB] border border-[#EAECF0]">
        <div className="text-xs min-w-0">
          <div className="font-semibold text-[#101828]">Link Cổng Phụ huynh (Zero-Login trên Zalo)</div>
          <div className="font-mono text-[#4F46E5] truncate mt-0.5">{parentUrl}</div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(parentUrl).catch(() => {});
              notify("Đã copy Link Phụ huynh!");
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-[#D0D5DD] text-[#344054] cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy link
          </button>
          {isTeacher && (
            <button
              type="button"
              onClick={handleRotate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-[#D0D5DD] text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Đổi link mới
            </button>
          )}
        </div>
      </div>

      {isTeacher && (
        <div className="flex items-center justify-between p-3 rounded-xl bg-[#F9FAFB] border border-[#EAECF0] text-xs">
          <div>
            <div className="font-semibold text-[#101828]">Quỹ buổi học bù chờ xếp</div>
            <div className="text-[#667085]">Tự cộng khi nghỉ có phép · Trừ khi bé đi học bù</div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleMakeup(-1)}
              className="w-8 h-8 rounded-lg border border-[#D0D5DD] bg-white flex items-center justify-center cursor-pointer"
              aria-label="Trừ 1 buổi bù"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="text-sm font-bold tabular-nums w-8 text-center">{makeup}</span>
            <button
              type="button"
              onClick={() => handleMakeup(1)}
              className="w-8 h-8 rounded-lg border border-[#D0D5DD] bg-white flex items-center justify-center cursor-pointer"
              aria-label="Cộng 1 buổi bù"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
