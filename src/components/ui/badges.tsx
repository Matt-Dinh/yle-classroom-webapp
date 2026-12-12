"use client";

import React from "react";
import { Volume2, Clock } from "lucide-react";
import { evaluateShields, YLE_LEVEL_META, type YleLevel } from "@/lib/shields";
import type { AttendanceStatus } from "@/lib/billing";
import { CambridgeShieldIcon } from "../illustrations";

export function YleLevelBadge({ level }: { level: YleLevel }) {
  const m = YLE_LEVEL_META[level];
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full whitespace-nowrap"
      style={{ backgroundColor: m.bg, color: m.text, border: `1px solid ${m.border}` }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: m.dotColor }} />
      {m.label}
    </span>
  );
}

const ATT_STYLE: Record<AttendanceStatus, { label: string; dot: string; bg: string; text: string; border: string }> = {
  present: { label: "Có mặt", dot: "#12B76A", bg: "#ECFDF3", text: "#027A48", border: "#ABEFC6" },
  excused: { label: "Nghỉ phép", dot: "#F79009", bg: "#FFFAEB", text: "#B54708", border: "#FEDF89" },
  unexcused: { label: "Nghỉ KP", dot: "#F04438", bg: "#FEF3F2", text: "#B42318", border: "#FECDCA" },
  makeup: { label: "Học bù", dot: "#0E9384", bg: "#F0FDF9", text: "#107569", border: "#99F6E0" },
  paused: { label: "Bảo lưu", dot: "#667085", bg: "#F2F4F7", text: "#344054", border: "#D0D5DD" },
};

export function AttendanceStatusBadge({ status }: { status: AttendanceStatus }) {
  const st = ATT_STYLE[status] ?? ATT_STYLE.present;
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full whitespace-nowrap"
      style={{ backgroundColor: st.bg, color: st.text, border: `1px solid ${st.border}` }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: st.dot }} />
      {st.label}
    </span>
  );
}

export function InvoiceStatusBadge({
  status,
  isOverdue,
}: {
  status: "draft" | "sent" | "pending_verify" | "paid";
  isOverdue?: boolean;
}) {
  if (status === "paid") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-[#ECFDF3] text-[#027A48] border border-[#ABEFC6]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#12B76A]" />
        Đã đóng
      </span>
    );
  }
  if (status === "pending_verify") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-[#EEF2FF] text-[#4338CA] border border-[#C7D2FE]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#4F46E5]" />
        Chờ đối soát
      </span>
    );
  }
  if (isOverdue) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-[#FEF3F2] text-[#B42318] border border-[#FECDCA]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#F04438]" />
        Quá hạn &gt; 10 ngày
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-[#FFFAEB] text-[#B54708] border border-[#FEDF89]">
      <span className="w-1.5 h-1.5 rounded-full bg-[#F79009]" />
      {status === "sent" ? "Chờ thanh toán" : "Bản nháp"}
    </span>
  );
}

export function ShieldMeter15({
  listening,
  readingWriting,
  speaking,
  level = "starters",
}: {
  listening: number;
  readingWriting: number;
  speaking: number;
  level?: YleLevel;
}) {
  const result = evaluateShields(listening, readingWriting, speaking, level);
  const rows = [
    { label: "Listening", val: result.listening },
    { label: "Reading & Writing", val: result.readingWriting },
    { label: "Speaking", val: result.speaking },
  ];

  const verdictStyle =
    result.status === "green"
      ? { bg: "#ECFDF3", text: "#027A48" }
      : result.status === "red"
      ? { bg: "#FEF3F2", text: "#B42318" }
      : { bg: "#FFFAEB", text: "#B54708" };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-[#667085]">
          Thang điểm Cambridge YLE
        </span>
        <span
          className="text-xs font-bold px-2.5 py-0.5 rounded-full tabular-nums"
          style={{
            backgroundColor: result.status === "red" ? "#FEF3F2" : "#FFF6D6",
            color: result.status === "red" ? "#B42318" : "#B58000",
          }}
        >
          {result.total} / 15 Khiên
        </span>
      </div>

      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between text-xs">
            <span className="font-medium text-[#475467]">{r.label}</span>
            <div className="flex items-center gap-1" aria-label={`${r.label}: ${r.val} trên 5 khiên`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <CambridgeShieldIcon key={n} filled={n <= r.val} />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div
        className="text-xs font-medium p-2.5 rounded-lg vn-body"
        style={{ backgroundColor: verdictStyle.bg, color: verdictStyle.text }}
      >
        {result.verdict}
      </div>
    </div>
  );
}

export function speakEnglishGb(text: string, rate = 1.0): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "en-GB";
  utter.rate = rate;
  const voices = window.speechSynthesis.getVoices();
  const gbVoice = voices.find((v) => v.lang.toLowerCase().startsWith("en-gb"));
  if (gbVoice) utter.voice = gbVoice;
  window.speechSynthesis.speak(utter);
}

export function PronounceButtons({
  text,
  compact = false,
  kidStyle = false,
}: {
  text: string;
  compact?: boolean;
  kidStyle?: boolean;
}) {
  if (kidStyle) {
    return (
      <div className="inline-flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => speakEnglishGb(text, 1.0)}
          className="font-kid duo-btn duo-btn-blue inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold cursor-pointer"
        >
          <Volume2 className="w-5 h-5" />
          NGHE CHUẨN
        </button>
        <button
          type="button"
          onClick={() => speakEnglishGb(text, 0.72)}
          className="font-kid duo-tile inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl text-sm font-bold cursor-pointer text-[#1899D6]"
        >
          <Clock className="w-4 h-4" />
          CHẬM 0.7x
        </button>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => speakEnglishGb(text, 1.0)}
        title="Nghe phát âm chuẩn Anh-Anh (1.0x)"
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#EEF2FF] text-[#4338CA] hover:bg-[#E0E7FF] transition cursor-pointer"
      >
        <Volume2 className="w-3.5 h-3.5" />
        {!compact && <span>Nghe</span>}
      </button>
      <button
        type="button"
        onClick={() => speakEnglishGb(text, 0.72)}
        title="Nghe chậm 0.7x"
        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium bg-white border border-[#D0D5DD] text-[#475467] hover:bg-[#F9FAFB] transition cursor-pointer"
      >
        <Clock className="w-3.5 h-3.5" />
        <span>0.7x</span>
      </button>
    </div>
  );
}
