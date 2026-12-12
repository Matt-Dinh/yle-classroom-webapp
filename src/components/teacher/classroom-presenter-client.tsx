"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Star,
  Dices,
  Timer,
  Play,
  Pause,
  RotateCcw,
  AlertCircle,
} from "lucide-react";
import type { StudentRecord, VocabItem, YleUnit } from "@/lib/db/types";
import { VocabIllustration } from "@/components/illustrations";
import { PronounceButtons, speakEnglishGb, YleLevelBadge } from "@/components/ui/badges";

export function ClassroomPresenterClient({
  unit,
  vocab,
  students,
  missedWords,
}: {
  unit: YleUnit;
  vocab: VocabItem[];
  students: StudentRecord[];
  missedWords: string[];
}) {
  const [onlyMissed, setOnlyMissed] = useState(false);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [tool, setTool] = useState<"none" | "stars" | "wheel" | "timer">("none");

  // Live class star board
  const [starsMap, setStarsMap] = useState<Record<string, number>>(() =>
    Object.fromEntries(students.map((s) => [s.id, 0]))
  );

  // Lucky Wheel random student picker
  const [pickedStudent, setPickedStudent] = useState<string | null>(null);
  const [spinning, setSpinning] = useState(false);
  const wheelIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (wheelIntervalRef.current) {
        clearInterval(wheelIntervalRef.current);
        wheelIntervalRef.current = null;
      }
    };
  }, []);

  // Class Countdown Timer
  const [secondsLeft, setSecondsLeft] = useState(180);
  const [timerRunning, setTimerRunning] = useState(false);

  const deck = useMemo(() => {
    if (!onlyMissed || missedWords.length === 0) return vocab;
    const filtered = vocab.filter((v) =>
      missedWords.some((mw) => mw.toLowerCase() === v.word.toLowerCase())
    );
    return filtered.length > 0 ? filtered : vocab;
  }, [vocab, onlyMissed, missedWords]);

  const currentCard = deck[index % Math.max(1, deck.length)];

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isInteractive =
        target && ["BUTTON", "INPUT", "TEXTAREA", "SELECT", "A"].includes(target.tagName);
      if (e.code === "Space" && !isInteractive) {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.code === "ArrowRight") {
        setFlipped(false);
        setIndex((i) => (i + 1) % Math.max(1, deck.length));
      } else if (e.code === "ArrowLeft") {
        setFlipped(false);
        setIndex((i) => (i - 1 + Math.max(1, deck.length)) % Math.max(1, deck.length));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deck.length]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [timerRunning]);

  function spinLuckyWheel() {
    if (students.length === 0 || spinning) return;
    if (wheelIntervalRef.current) clearInterval(wheelIntervalRef.current);
    setSpinning(true);
    let ticks = 0;
    wheelIntervalRef.current = setInterval(() => {
      const random = students[Math.floor(Math.random() * students.length)];
      setPickedStudent(`${random.fullName} (${random.englishName})`);
      ticks++;
      if (ticks >= 14) {
        if (wheelIntervalRef.current) {
          clearInterval(wheelIntervalRef.current);
          wheelIntervalRef.current = null;
        }
        setSpinning(false);
      }
    }, 80);
  }

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="space-y-5">
      {/* Presenter Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#EAECF0] rounded-2xl px-4 py-3 shadow-u-xs">
        <div className="flex items-center gap-3">
          <Link
            href="/library"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#475467] hover:text-[#101828]"
          >
            <ArrowLeft className="w-4 h-4" />
            Kho học liệu
          </Link>
          <span className="text-[#EAECF0]">|</span>
          <YleLevelBadge level={unit.yleLevel} />
          <span className="text-sm font-bold text-[#101828]">{unit.title}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {missedWords.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setOnlyMissed((v) => !v);
                setIndex(0);
                setFlipped(false);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                onlyMissed
                  ? "bg-[#FFFAEB] border-[#F79009] text-[#B54708]"
                  : "bg-white border-[#D0D5DD] text-[#344054]"
              }`}
            >
              <AlertCircle className="w-3.5 h-3.5" />
              Ôn từ lớp hay sai ({missedWords.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => setTool(tool === "stars" ? "none" : "stars")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              tool === "stars" ? "bg-[#FFF6D6] border-[#FFC800] text-[#B58000]" : "bg-white border-[#D0D5DD]"
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            Bảng sao
          </button>
          <button
            type="button"
            onClick={() => setTool(tool === "wheel" ? "none" : "wheel")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              tool === "wheel" ? "bg-[#EEF2FF] border-[#4F46E5] text-[#4338CA]" : "bg-white border-[#D0D5DD]"
            }`}
          >
            <Dices className="w-3.5 h-3.5" />
            Vòng quay gọi tên
          </button>
          <button
            type="button"
            onClick={() => setTool(tool === "timer" ? "none" : "timer")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
              tool === "timer" ? "bg-[#ECFDF3] border-[#12B76A] text-[#027A48]" : "bg-white border-[#D0D5DD]"
            }`}
          >
            <Timer className="w-3.5 h-3.5" />
            Đồng hồ ({mm}:{ss})
          </button>
        </div>
      </div>

      {/* Main Flashcard Stage — Duolingo Pure White Oversized Projection */}
      {currentCard ? (
        <div className="bg-white border-2 border-[#E5E5E5] rounded-3xl p-6 sm:p-10 text-center space-y-6">
          <div className="flex items-center justify-between text-xs font-semibold text-[#667085]">
            <span>Thẻ {(index % deck.length) + 1} / {deck.length}</span>
            <span>Nhấn Space hoặc chạm thẻ để lật · Phím ← / → chuyển thẻ</span>
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => setFlipped((f) => !f)}
            onKeyDown={(e) => {
              if (e.key === "Enter") setFlipped((f) => !f);
            }}
            className="min-h-[300px] flex flex-col items-center justify-center gap-5 cursor-pointer select-none rounded-2xl p-6 transition hover:bg-[#F9FAFB]"
          >
            <VocabIllustration
              illustrationKey={currentCard.illustrationKey}
              word={currentCard.word}
              className="w-36 h-36 sm:w-44 sm:h-44"
            />

            {!flipped ? (
              <div className="space-y-2">
                <div className="font-kid text-2xl font-bold text-[#667085]">
                  What is this? — Chạm để lật đáp án
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 pop-bounce">
                <div className="font-kid text-5xl sm:text-6xl font-bold text-[#101828] heading-tight">
                  {currentCard.word}
                </div>
                <div className="font-mono text-lg text-[#4F46E5]">{currentCard.ipa}</div>
                <div className="text-xl font-bold text-[#027A48]">{currentCard.meaningVi}</div>
                <p className="text-base text-[#475467] max-w-xl mx-auto pt-1">
                  &ldquo;{currentCard.exampleSentence}&rdquo;
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setIndex((i) => (i - 1 + deck.length) % deck.length);
              }}
              className="duo-tile inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl text-sm font-bold text-[#3C3C3C] cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
              Trước
            </button>

            <PronounceButtons text={flipped ? `${currentCard.word}. ${currentCard.exampleSentence}` : currentCard.word} kidStyle />

            <button
              type="button"
              onClick={() => {
                setFlipped((f) => !f);
                speakEnglishGb(currentCard.word, 1.0);
              }}
              className="font-kid duo-btn duo-btn-green inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold cursor-pointer"
            >
              <RotateCw className="w-4 h-4" />
              {flipped ? "ÚP THẺ" : "LẬT ĐÁP ÁN"}
            </button>

            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setIndex((i) => (i + 1) % deck.length);
              }}
              className="duo-tile inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl text-sm font-bold text-[#3C3C3C] cursor-pointer"
            >
              Tiếp
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-10 text-center text-sm text-[#667085]">
          Unit này chưa có Flashcard.
        </div>
      )}

      {/* Interactive Classroom Toolkit Panels */}
      {tool === "stars" && (
        <div className="bg-white border border-[#EAECF0] rounded-2xl p-5 shadow-u-sm space-y-3">
          <h3 className="text-sm font-bold text-[#101828]">Bảng tích sao thi đua trên lớp (1 chạm)</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {students.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStarsMap((prev) => ({ ...prev, [s.id]: (prev[s.id] ?? 0) + 1 }))}
                className="duo-tile rounded-2xl p-3.5 text-left flex items-center justify-between cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#101828] truncate">{s.fullName}</div>
                  <div className="text-[11px] text-[#667085]">{s.englishName}</div>
                </div>
                <span className="font-kid text-base font-bold text-[#B58000] bg-[#FFF6D6] px-2.5 py-1 rounded-full tabular-nums">
                  +{starsMap[s.id] ?? 0}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {tool === "wheel" && (
        <div className="bg-white border border-[#EAECF0] rounded-2xl p-6 shadow-u-sm text-center space-y-4">
          <h3 className="text-sm font-bold text-[#101828]">Vòng quay gọi tên ngẫu nhiên</h3>
          <div className="font-kid text-3xl font-bold text-[#4F46E5] min-h-[44px] flex items-center justify-center">
            {pickedStudent ?? "Bấm nút Quay để chọn 1 bạn trả lời!"}
          </div>
          <button
            type="button"
            disabled={spinning}
            onClick={spinLuckyWheel}
            className="font-kid duo-btn duo-btn-gold inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-base font-bold cursor-pointer"
          >
            <Dices className="w-5 h-5" />
            {spinning ? "ĐANG QUAY..." : "QUAY GỌI TÊN"}
          </button>
        </div>
      )}

      {tool === "timer" && (
        <div className="bg-white border border-[#EAECF0] rounded-2xl p-6 shadow-u-sm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="font-mono text-4xl font-bold tabular-nums text-[#101828]">
            {mm}:{ss}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {[60, 180, 300].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => {
                  setTimerRunning(false);
                  setSecondsLeft(sec);
                }}
                className="px-3 py-2 rounded-lg text-xs font-semibold bg-[#F9FAFB] border border-[#D0D5DD] cursor-pointer"
              >
                {sec / 60} phút
              </button>
            ))}
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-[#4F46E5] text-white cursor-pointer"
            >
              {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {timerRunning ? "Tạm dừng" : "Bắt đầu"}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setSecondsLeft(180);
              }}
              className="p-2 rounded-lg border border-[#D0D5DD] cursor-pointer"
              aria-label="Đặt lại đồng hồ"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
