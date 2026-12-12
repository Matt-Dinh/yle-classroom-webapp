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
  present: { label: "Có mặt", dot: "var(--color-good)", bg: "var(--color-good-soft)", text: "var(--color-good-ink)", border: "var(--color-good-line)" },
  excused: { label: "Nghỉ phép", dot: "var(--color-notice)", bg: "var(--color-notice-soft)", text: "var(--color-notice-ink)", border: "var(--color-notice-line)" },
  unexcused: { label: "Nghỉ KP", dot: "var(--color-danger)", bg: "var(--color-danger-soft)", text: "var(--color-danger-ink)", border: "var(--color-danger-line)" },
  makeup: { label: "Học bù", dot: "var(--color-info)", bg: "var(--color-info-soft)", text: "var(--color-info-ink)", border: "var(--color-info-line)" },
  paused: { label: "Bảo lưu", dot: "var(--color-ink-muted)", bg: "var(--color-canvas-muted)", text: "var(--color-ink-strong)", border: "var(--color-line-strong)" },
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
      <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-good-soft text-good-ink border border-good-line">
        <span className="w-1.5 h-1.5 rounded-full bg-good" />
        Đã đóng
      </span>
    );
  }
  if (status === "pending_verify") {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-brand-soft text-brand-hover border border-brand-line">
        <span className="w-1.5 h-1.5 rounded-full bg-brand" />
        Chờ đối soát
      </span>
    );
  }
  if (isOverdue) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-danger-soft text-danger-ink border border-danger-line">
        <span className="w-1.5 h-1.5 rounded-full bg-danger" />
        Quá hạn &gt; 10 ngày
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-full bg-notice-soft text-notice-ink border border-notice-line">
      <span className="w-1.5 h-1.5 rounded-full bg-notice" />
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
      ? { bg: "var(--color-good-soft)", text: "var(--color-good-ink)" }
      : result.status === "red"
      ? { bg: "var(--color-danger-soft)", text: "var(--color-danger-ink)" }
      : { bg: "var(--color-notice-soft)", text: "var(--color-notice-ink)" };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
          Thang điểm Cambridge YLE
        </span>
        <span
          className="text-xs font-bold px-2.5 py-0.5 rounded-full tabular-nums"
          style={{
            backgroundColor: result.status === "red" ? "var(--color-danger-soft)" : "var(--color-reward-soft)",
            color: result.status === "red" ? "var(--color-danger-ink)" : "var(--color-reward-ink)",
          }}
        >
          {result.total} / 15 Khiên
        </span>
      </div>

      <div className="space-y-2">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between text-xs">
            <span className="font-medium text-ink-soft">{r.label}</span>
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
          className="font-kid ss-button ss-button-audio ss-button-play inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold cursor-pointer"
        >
          <Volume2 className="w-5 h-5" />
          NGHE CHUẨN
        </button>
        <button
          type="button"
          onClick={() => speakEnglishGb(text, 0.72)}
          className="font-kid ss-tile inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl text-sm font-bold cursor-pointer text-audio"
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
        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-brand-soft text-brand-hover hover:bg-brand-line transition cursor-pointer"
      >
        <Volume2 className="w-3.5 h-3.5" />
        {!compact && <span>Nghe</span>}
      </button>
      <button
        type="button"
        onClick={() => speakEnglishGb(text, 0.72)}
        title="Nghe chậm 0.7x"
        className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-xs font-medium bg-surface border border-line-strong text-ink-soft hover:bg-page transition cursor-pointer"
      >
        <Clock className="w-3.5 h-3.5" />
        <span>0.7x</span>
      </button>
    </div>
  );
}
