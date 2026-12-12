"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Volume2,
  Delete,
  Star,
  Flame,
  Trophy,
  Mic,
  Square,
  Check,
  RotateCw,
  LogOut,
  ArrowLeft,
  Clock,
  Sparkles,
} from "lucide-react";
import type { VocabItem, YleUnit } from "@/lib/db/types";
import { MascotOwl, StudentAvatar, VocabIllustration } from "@/components/illustrations";
import { speakEnglishGb } from "@/components/ui/badges";

interface RosterKid {
  id: string;
  shortName: string;
  englishName: string;
  avatarId: string;
  totalStars: number;
}

interface ActiveKidState {
  id: string;
  fullName: string;
  englishName: string;
  avatarId: string;
  totalStars: number;
  completedMissions: number;
}

type GameMode = "hub" | "flashcard" | "listen_tap" | "word_builder" | "read_match" | "speaking";

const WEATHER_ADJECTIVES = new Set(["sunny", "cloudy", "windy", "rainy", "cold", "hot"]);
const WEATHER_VERBS = new Set(["snowing", "raining"]);

/**
 * Generates grammatically accurate Cambridge YLE English statements for Read & Match
 * (avoids ungrammatical "This is a elephant" or "This is a snowing").
 */
export function buildReadMatchStatement(word: string): string {
  const clean = word.trim().toLowerCase();
  if (WEATHER_VERBS.has(clean)) return `It is ${clean} outside.`;
  if (WEATHER_ADJECTIVES.has(clean)) return `The weather is ${clean} today.`;
  const article = /^[aeiou]/.test(clean) ? "an" : "a";
  return `This is ${article} ${clean}.`;
}

function playChime(good: boolean) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = "sine";
    osc.frequency.setValueAtTime(good ? 587 : 310, ctx.currentTime);
    if (good) osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.11, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch {
    // AudioContext blocked or unavailable
  }
}

export function KidPortalClient({
  className,
  roster,
  initialKid,
  activeUnit: initialUnit,
  vocab: initialVocab,
}: {
  className: string;
  roster: RosterKid[];
  initialKid: ActiveKidState | null;
  activeUnit: YleUnit | null;
  vocab: VocabItem[];
}) {
  const router = useRouter();
  const [kid, setKid] = useState<ActiveKidState | null>(initialKid);
  const [activeUnit, setActiveUnit] = useState<YleUnit | null>(initialUnit);
  const [vocab, setVocab] = useState<VocabItem[]>(initialVocab);

  const [pickedRoster, setPickedRoster] = useState<RosterKid | null>(null);
  const [pin, setPin] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [mode, setMode] = useState<GameMode>("hub");
  const [roundIdx, setRoundIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [missedWords, setMissedWords] = useState<string[]>([]);
  const [isAdvancing, setIsAdvancing] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: "info" | "good" | "retry"; text: string } | null>(null);
  const [shakeId, setShakeId] = useState<string | null>(null);
  const [missionComplete, setMissionComplete] = useState<{ score: number; starsEarned: number } | null>(null);

  const [cardFlipped, setCardFlipped] = useState(false);
  const [selectedTileKeys, setSelectedTileKeys] = useState<{ key: string; ch: string }[]>([]);

  // Speaking Recorder state & cleanup refs
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [audioDataUrl, setAudioDataUrl] = useState<string | null>(null);
  const [speakingSubmitted, setSpeakingSubmitted] = useState(false);
  const [speakingSubmitting, setSpeakingSubmitting] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Release microphone and timers on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const gameWords = useMemo(() => vocab.slice(0, 6), [vocab]);
  const currentWord = gameWords[roundIdx % Math.max(1, gameWords.length)];

  const listenOptions = useMemo(() => {
    if (!currentWord || gameWords.length === 0) return [];
    const others = gameWords.filter((w) => w.id !== currentWord.id).slice(0, 3);
    const list = [currentWord, ...others];
    return list.sort(
      (a, b) => ((a.word.charCodeAt(0) + roundIdx) % 7) - ((b.word.charCodeAt(0) + roundIdx) % 7)
    );
  }, [currentWord, gameWords, roundIdx]);

  const scrambledLetters = useMemo(() => {
    if (!currentWord) return [];
    return currentWord.word
      .toLowerCase()
      .split("")
      .map((ch, idx) => ({ ch, key: `${roundIdx}-${idx}-${ch}` }))
      .sort((a, b) => a.ch.localeCompare(b.ch) || b.key.localeCompare(a.key));
  }, [currentWord, roundIdx]);

  const readStatement = useMemo(() => {
    if (!currentWord || gameWords.length === 0) return null;
    const isTrue = roundIdx % 2 === 0;
    const displayWord = isTrue
      ? currentWord.word
      : gameWords[(roundIdx + 1) % gameWords.length].word;
    return {
      isTrue,
      sentence: buildReadMatchStatement(displayWord),
    };
  }, [currentWord, gameWords, roundIdx]);

  async function handlePinDigit(digit: string) {
    if (!pickedRoster || authLoading) return;
    if (digit === "SPEAK") {
      speakEnglishGb("Please enter your four digit code!", 0.9);
      return;
    }
    if (digit === "DEL") {
      setPin((p) => p.slice(0, -1));
      setAuthError("");
      return;
    }
    const nextPin = (pin + digit).slice(0, 4);
    setPin(nextPin);
    setAuthError("");

    if (nextPin.length === 4) {
      setAuthLoading(true);
      try {
        const res = await fetch("/api/student-auth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ studentId: pickedRoster.id, pin: nextPin }),
        });
        const data = await res.json();
        if (!res.ok) {
          playChime(false);
          setAuthError(data.error || "Mã PIN chưa đúng!");
          setPin("");
          return;
        }
        playChime(true);
        setKid({
          id: data.student.id,
          fullName: data.student.fullName,
          englishName: data.student.englishName,
          avatarId: data.student.avatarId,
          totalStars: data.student.totalStars,
          completedMissions: data.student.completedMissions ?? 0,
        });
        if (data.activeUnit) setActiveUnit(data.activeUnit);
        if (Array.isArray(data.vocab) && data.vocab.length > 0) setVocab(data.vocab);
        setPin("");
        router.refresh();
      } finally {
        setAuthLoading(false);
      }
    }
  }

  async function handleLogoutKid() {
    stopRecording();
    await fetch("/api/student-auth", { method: "DELETE" });
    setKid(null);
    setPickedRoster(null);
    setMode("hub");
    router.refresh();
  }

  function startMode(nextMode: GameMode) {
    stopRecording();
    setMode(nextMode);
    setRoundIdx(0);
    setCorrectCount(0);
    setMissedWords([]);
    setIsAdvancing(false);
    setFeedback(null);
    setMissionComplete(null);
    setCardFlipped(false);
    setSelectedTileKeys([]);
    setSpeakingSubmitted(false);
    setAudioDataUrl(null);
    if (nextMode === "listen_tap" && gameWords[0]) {
      setTimeout(() => speakEnglishGb(gameWords[0].word, 0.95), 250);
    }
  }

  async function finishGame(
    gameType: "flashcard" | "listen_tap" | "word_builder" | "read_match",
    finalCorrect: number,
    finalMissed: string[]
  ) {
    const total = Math.max(1, gameWords.length);
    const score = Math.min(100, Math.max(0, Math.round((finalCorrect / total) * 100)));
    if (!activeUnit) {
      setMissionComplete({ score, starsEarned: 2 });
      setIsAdvancing(false);
      return;
    }
    try {
      const res = await fetch("/api/practice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unitId: activeUnit.id,
          gameType,
          scorePercent: score,
          missedWords: [...new Set(finalMissed)].slice(0, 20),
        }),
      });
      const data = await res.json();
      if (res.ok && kid) {
        setKid({ ...kid, totalStars: data.totalStars, completedMissions: kid.completedMissions + 1 });
        setMissionComplete({ score, starsEarned: data.starsEarned });
      } else {
        setMissionComplete({ score, starsEarned: 2 });
      }
    } finally {
      setIsAdvancing(false);
    }
  }

  function advanceOrFinish(
    gameType: "listen_tap" | "word_builder" | "read_match",
    nextCorrect: number,
    nextMissed: string[]
  ) {
    if (roundIdx + 1 >= gameWords.length) {
      finishGame(gameType, nextCorrect, nextMissed);
    } else {
      const nextIdx = roundIdx + 1;
      setRoundIdx(nextIdx);
      setSelectedTileKeys([]);
      setFeedback(null);
      setIsAdvancing(false);
      if (gameType === "listen_tap" && gameWords[nextIdx]) {
        setTimeout(() => speakEnglishGb(gameWords[nextIdx].word, 0.95), 300);
      }
    }
  }

  function handleListenPick(item: VocabItem) {
    if (!currentWord || isAdvancing) return;
    if (item.id === currentWord.id) {
      setIsAdvancing(true);
      playChime(true);
      const nextCorrect = correctCount + 1;
      setCorrectCount(nextCorrect);
      setFeedback({ tone: "good", text: `Tuyệt vời! Chính xác là "${currentWord.word}"!` });
      setTimeout(() => advanceOrFinish("listen_tap", nextCorrect, missedWords), 750);
    } else {
      playChime(false);
      setShakeId(item.id);
      setTimeout(() => setShakeId(null), 320);
      if (!missedWords.includes(currentWord.word)) {
        setMissedWords((m) => [...m, currentWord.word]);
      }
      setFeedback({ tone: "retry", text: "Gần đúng rồi! Con bấm Loa nghe lại và thử thêm lần nữa nhé!" });
    }
  }

  function handleReadMatchAnswer(answerTrue: boolean) {
    if (!readStatement || !currentWord || isAdvancing) return;
    if (answerTrue === readStatement.isTrue) {
      setIsAdvancing(true);
      playChime(true);
      const nextCorrect = correctCount + 1;
      setCorrectCount(nextCorrect);
      setFeedback({ tone: "good", text: "Xuất sắc! Con đọc hiểu rất chính xác!" });
      setTimeout(() => advanceOrFinish("read_match", nextCorrect, missedWords), 750);
    } else {
      playChime(false);
      const nextMissed = missedWords.includes(currentWord.word)
        ? missedWords
        : [...missedWords, currentWord.word];
      setMissedWords(nextMissed);
      setFeedback({ tone: "retry", text: `Gần đúng rồi! Hình này là "${currentWord.word}", con thử lại nhé!` });
    }
  }

  function handleWordBuilderLetter(tile: { key: string; ch: string }) {
    if (!currentWord || isAdvancing) return;
    const target = currentWord.word.toLowerCase();
    if (selectedTileKeys.length >= target.length) return;
    if (selectedTileKeys.some((t) => t.key === tile.key)) return;

    const next = [...selectedTileKeys, tile];
    setSelectedTileKeys(next);
    const built = next.map((t) => t.ch).join("");

    if (built.length === target.length) {
      if (built === target) {
        setIsAdvancing(true);
        playChime(true);
        const nextCorrect = correctCount + 1;
        setCorrectCount(nextCorrect);
        setFeedback({ tone: "good", text: `Chuẩn không cần chỉnh: "${currentWord.word}"!` });
        setTimeout(() => advanceOrFinish("word_builder", nextCorrect, missedWords), 750);
      } else {
        playChime(false);
        if (!missedWords.includes(currentWord.word)) {
          setMissedWords((m) => [...m, currentWord.word]);
        }
        setFeedback({ tone: "retry", text: "Sắp đúng rồi! Con bấm Xóa ghép lại để thử lại nhé!" });
      }
    }
  }

  async function startRecording() {
    setAudioDataUrl(null);
    setRecSeconds(0);
    setFeedback(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : MediaRecorder.isTypeSupported("audio/mp4")
        ? "audio/mp4"
        : "";
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      const chunks: BlobPart[] = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        const blob = new Blob(chunks, { type: recorder.mimeType || "audio/webm" });
        const reader = new FileReader();
        reader.onloadend = () => setAudioDataUrl(String(reader.result));
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);

      timerRef.current = setInterval(() => {
        setRecSeconds((sec) => {
          if (sec >= 29) {
            stopRecording();
            return 30;
          }
          return sec + 1;
        });
      }, 1000);
    } catch {
      setFeedback({
        tone: "retry",
        text: "Trình duyệt chưa cấp quyền Micro. Hãy bật quyền Micro để thu âm giọng nói của con nhé!",
      });
    }
  }

  function stopRecording() {
    if (timerRef.current) clearInterval(timerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setRecording(false);
  }

  async function submitSpeaking() {
    if (!activeUnit || !audioDataUrl || speakingSubmitting) return;
    setSpeakingSubmitting(true);
    try {
      const res = await fetch("/api/speaking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unitId: activeUnit.id,
          promptText: `Describe 2 words you learned in ${activeUnit.title} (${gameWords.slice(0, 3).map((w) => w.word).join(", ")}).`,
          audioDataUrl,
          durationSeconds: Math.max(1, recSeconds),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ tone: "retry", text: data.error || "Chưa gửi được bài ghi âm, con thử lại nhé!" });
        return;
      }
      playChime(true);
      setSpeakingSubmitted(true);
    } finally {
      setSpeakingSubmitting(false);
    }
  }

  // ==================== VIEW 1: AVATAR + 4-DIGIT PIN LOGIN ====================
  if (!kid) {
    return (
      <div className="min-h-screen bg-white text-[#3C3C3C] px-4 py-8">
        <div className="max-w-2xl mx-auto space-y-7">
          <div className="flex items-center justify-between">
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#777777] hover:text-[#3C3C3C]">
              <ArrowLeft className="w-4 h-4" />
              Trang chủ
            </Link>
            <span className="font-kid text-xs font-bold px-3 py-1 rounded-full bg-[#DDF4FF] text-[#1899D6]">
              LỚP {className.toUpperCase()}
            </span>
          </div>

          <div className="text-center space-y-2">
            <div className="w-20 h-20 mx-auto">
              <MascotOwl className="w-20 h-20" />
            </div>
            <h1 className="font-kid text-3xl font-bold text-[#3C3C3C]">
              {pickedRoster ? `Xin chào ${pickedRoster.shortName}!` : "Chào con! Con là bạn nào?"}
            </h1>
            <p className="text-sm text-[#777777]">
              {pickedRoster
                ? "Bấm 4 số bí mật của con để mở nhiệm vụ nhé!"
                : "Chạm vào hình nhân vật và tên của con để bắt đầu chơi ôn từ vựng"}
            </p>
          </div>

          {!pickedRoster ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {roster.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setPickedRoster(st);
                    setPin("");
                    setAuthError("");
                  }}
                  className="duo-tile rounded-3xl p-5 flex flex-col items-center gap-3 cursor-pointer"
                >
                  <StudentAvatar avatarId={st.avatarId} className="w-16 h-16" />
                  <div className="text-center">
                    <div className="font-kid text-lg font-bold text-[#3C3C3C]">{st.shortName}</div>
                    <div className="text-xs font-semibold text-[#777777]">{st.englishName}</div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="max-w-xs mx-auto space-y-5">
              <div className="flex items-center justify-center gap-3">
                <StudentAvatar avatarId={pickedRoster.avatarId} className="w-14 h-14" />
                <div>
                  <div className="font-kid text-xl font-bold">{pickedRoster.shortName}</div>
                  <div className="flex gap-2.5 mt-2" aria-label={`Đã nhập ${pin.length} trên 4 số PIN`}>
                    {[0, 1, 2, 3].map((i) => (
                      <span
                        key={i}
                        className="w-4 h-4 rounded-full transition-all"
                        style={{ backgroundColor: i < pin.length ? "#58CC02" : "#E5E5E5" }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {authError && (
                <div role="alert" className="p-3 rounded-2xl bg-[#FFF0D6] border-2 border-[#FF9600] text-center text-xs font-bold text-[#CC7800]">
                  {authError}
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                {["1", "2", "3", "4", "5", "6", "7", "8", "9", "SPEAK", "0", "DEL"].map((k) => (
                  <button
                    key={k}
                    type="button"
                    disabled={authLoading}
                    aria-label={
                      k === "SPEAK"
                        ? "Nghe giọng đọc hướng dẫn nhập mã PIN"
                        : k === "DEL"
                        ? "Xóa chữ số vừa nhập"
                        : `Số ${k}`
                    }
                    onClick={() => handlePinDigit(k)}
                    className="font-kid duo-key h-16 rounded-2xl text-2xl font-bold flex items-center justify-center cursor-pointer text-[#3C3C3C]"
                  >
                    {k === "SPEAK" ? (
                      <Volume2 className="w-6 h-6 text-[#1CB0F6]" />
                    ) : k === "DEL" ? (
                      <Delete className="w-6 h-6 text-[#777777]" />
                    ) : (
                      k
                    )}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setPickedRoster(null)}
                className="w-full py-2 text-xs font-bold text-[#777777] hover:text-[#3C3C3C] cursor-pointer"
              >
                ← Chọn lại bạn khác
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ==================== VIEW 2: TODAY'S MISSION HUB & MINI-GAMES ====================
  return (
    <div className="min-h-screen bg-white text-[#3C3C3C] px-4 py-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <header className="flex items-center justify-between gap-3 pb-4 border-b-2 border-[#E5E5E5]">
          <div className="flex items-center gap-3">
            {mode !== "hub" ? (
              <button
                type="button"
                onClick={() => {
                  stopRecording();
                  setMode("hub");
                }}
                className="w-11 h-11 rounded-xl border-2 border-[#E5E5E5] flex items-center justify-center cursor-pointer"
                aria-label="Quay lại danh sách nhiệm vụ"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            ) : (
              <StudentAvatar avatarId={kid.avatarId} className="w-11 h-11" />
            )}
            <div>
              <div className="font-kid text-lg font-bold text-[#3C3C3C]">{kid.fullName}</div>
              <div className="text-xs font-semibold text-[#777777]">
                {activeUnit?.title ?? "Nhiệm vụ tiếng Anh YLE"}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-kid inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-bold bg-[#FFF0D6] text-[#CC7800] tabular-nums">
              <Flame className="w-4 h-4 fill-[#FF9600] text-[#FF9600]" />
              {kid.completedMissions}
            </span>
            <span className="font-kid inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-bold bg-[#FFF6D6] text-[#B58000] tabular-nums">
              <Star className="w-4 h-4 fill-[#FFC800] text-[#E5A400]" />
              {kid.totalStars}
            </span>
            <button
              type="button"
              onClick={handleLogoutKid}
              aria-label="Đăng xuất học sinh"
              className="w-11 h-11 rounded-xl border-2 border-[#E5E5E5] text-[#777777] hover:text-[#3C3C3C] flex items-center justify-center cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {missionComplete ? (
          <div className="rounded-3xl p-8 border-2 border-[#58CC02] bg-[#D7FFB8]/40 text-center space-y-5 pop-bounce">
            <div className="w-20 h-20 mx-auto">
              <MascotOwl className="w-20 h-20" />
            </div>
            <h2 className="font-kid text-3xl font-bold text-[#58A700]">Hoàn thành xuất sắc!</h2>
            <div className="flex items-center justify-center gap-4">
              <div className="px-5 py-3 rounded-2xl bg-white border-2 border-[#E5E5E5]">
                <div className="text-xs font-bold text-[#777777]">ĐIỂM ĐÚNG</div>
                <div className="font-kid text-2xl font-bold text-[#58CC02] tabular-nums">{missionComplete.score}%</div>
              </div>
              <div className="px-5 py-3 rounded-2xl bg-white border-2 border-[#FFC800]">
                <div className="text-xs font-bold text-[#777777]">THƯỞNG SAO</div>
                <div className="font-kid text-2xl font-bold text-[#B58000] tabular-nums">+{missionComplete.starsEarned} sao</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => startMode("hub")}
              className="font-kid duo-btn duo-btn-green px-8 py-3.5 rounded-2xl text-base font-bold cursor-pointer"
            >
              CHỌN NHIỆM VỤ TIẾP THEO
            </button>
          </div>
        ) : mode === "hub" ? (
          <div className="space-y-5">
            <div className="flex items-center gap-4 p-4 rounded-3xl border-2 border-[#E5E5E5]">
              <MascotOwl className="w-16 h-16 shrink-0" />
              <div className="space-y-1">
                <div className="font-kid text-xl font-bold">Nhiệm vụ 5 phút hôm nay!</div>
                <p className="text-xs text-[#777777]">
                  Hoàn thành mini-game bám sát <strong>{activeUnit?.title}</strong> để tích sao đổi huy hiệu nhé.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {[
                { id: "flashcard" as const, title: "1. Ôn Flashcard Audio", sub: "Xem tranh & nghe đọc chuẩn Cambridge", color: "#1CB0F6" },
                { id: "listen_tap" as const, title: "2. Nghe – Chọn hình", sub: "Chuẩn bài thi YLE Listening Part 1", color: "#58CC02" },
                { id: "word_builder" as const, title: "3. Ghép chữ cái", sub: "Luyện đánh vần chuẩn Reading & Writing", color: "#FF9600" },
                { id: "read_match" as const, title: "4. Đọc – Chọn Đúng/Sai", sub: "Nhìn tranh và chọn YES hoặc NO", color: "#7C3AED" },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => startMode(m.id)}
                  className="duo-tile rounded-3xl p-5 text-left space-y-2 cursor-pointer"
                >
                  <span
                    className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full text-white"
                    style={{ backgroundColor: m.color }}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    +3 sao
                  </span>
                  <div className="font-kid text-xl font-bold text-[#3C3C3C]">{m.title}</div>
                  <div className="text-xs text-[#777777]">{m.sub}</div>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => startMode("speaking")}
              className="w-full duo-tile rounded-3xl p-5 flex items-center justify-between gap-4 cursor-pointer"
            >
              <div className="flex items-center gap-3.5 text-left">
                <span className="w-12 h-12 rounded-2xl bg-[#FFF0D6] text-[#FF9600] flex items-center justify-center shrink-0">
                  <Mic className="w-6 h-6" />
                </span>
                <div>
                  <div className="font-kid text-xl font-bold text-[#3C3C3C]">5. Luyện nói Speaking (Ghi âm 30 giây)</div>
                  <div className="text-xs text-[#777777]">Thu âm câu trả lời gửi cô giáo nghe chấm sao!</div>
                </div>
              </div>
              <Trophy className="w-6 h-6 text-[#FFC800] shrink-0" />
            </button>
          </div>
        ) : mode === "flashcard" && currentWord ? (
          <div className="space-y-5 text-center">
            <div className="h-4 rounded-full bg-[#E5E5E5] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#58CC02] transition-all"
                style={{ width: `${((roundIdx + 1) / gameWords.length) * 100}%` }}
              />
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={() => {
                setCardFlipped((f) => !f);
                speakEnglishGb(currentWord.word, 1.0);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") setCardFlipped((f) => !f);
              }}
              className="duo-tile rounded-3xl p-8 min-h-[280px] flex flex-col items-center justify-center gap-4 cursor-pointer"
            >
              <VocabIllustration illustrationKey={currentWord.illustrationKey} word={currentWord.word} className="w-32 h-32" />
              <div className="font-kid text-4xl font-bold text-[#3C3C3C]">{currentWord.word}</div>
              {cardFlipped ? (
                <div className="space-y-1">
                  <div className="font-mono text-sm text-[#1899D6]">{currentWord.ipa}</div>
                  <div className="text-lg font-bold text-[#58A700]">{currentWord.meaningVi}</div>
                  <p className="text-xs text-[#777777]">{currentWord.exampleSentence}</p>
                </div>
              ) : (
                <span className="text-xs font-bold text-[#1899D6]">Chạm vào thẻ để xem nghĩa tiếng Việt</span>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => speakEnglishGb(currentWord.word, 1.0)}
                className="font-kid duo-btn duo-btn-blue inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold cursor-pointer"
              >
                <Volume2 className="w-5 h-5" />
                NGHE LẠI
              </button>
              <button
                type="button"
                disabled={isAdvancing}
                onClick={() => {
                  if (roundIdx + 1 >= gameWords.length) {
                    setIsAdvancing(true);
                    finishGame("flashcard", gameWords.length, []);
                  } else {
                    setRoundIdx((i) => i + 1);
                    setCardFlipped(false);
                  }
                }}
                className="font-kid duo-btn duo-btn-green inline-flex items-center gap-2 px-6 py-3 rounded-2xl text-sm font-bold cursor-pointer"
              >
                <Check className="w-5 h-5" />
                {roundIdx + 1 >= gameWords.length ? "HOÀN THÀNH" : "TỪ TIẾP THEO"}
              </button>
            </div>
          </div>
        ) : mode === "listen_tap" && currentWord ? (
          <div className="space-y-5">
            <div className="h-4 rounded-full bg-[#E5E5E5] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#58CC02] transition-all"
                style={{ width: `${((roundIdx + 1) / gameWords.length) * 100}%` }}
              />
            </div>

            <div className="text-center space-y-3">
              <h2 className="font-kid text-2xl font-bold">Nghe và chạm vào đúng hình nhé!</h2>
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => speakEnglishGb(currentWord.word, 1.0)}
                  className="font-kid duo-btn duo-btn-blue inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl text-base font-bold cursor-pointer"
                >
                  <Volume2 className="w-5 h-5" />
                  NGHE TỪ MẪU
                </button>
                <button
                  type="button"
                  onClick={() => speakEnglishGb(currentWord.word, 0.7)}
                  className="font-kid duo-tile inline-flex items-center gap-1.5 px-4 py-3.5 rounded-2xl text-sm font-bold text-[#1899D6] cursor-pointer"
                >
                  <Clock className="w-4 h-4" />
                  CHẬM 0.7x
                </button>
              </div>
              {feedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className="text-sm font-bold"
                  style={{ color: feedback.tone === "good" ? "#58A700" : "#CC7800" }}
                >
                  {feedback.text}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              {listenOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isAdvancing}
                  onClick={() => handleListenPick(opt)}
                  className={`duo-tile rounded-3xl p-5 flex flex-col items-center justify-center gap-2.5 min-h-[150px] cursor-pointer disabled:opacity-75 ${
                    shakeId === opt.id ? "shake-gentle" : ""
                  }`}
                >
                  <VocabIllustration illustrationKey={opt.illustrationKey} word={opt.word} className="w-20 h-20" />
                  <span className="font-kid text-lg font-bold text-[#3C3C3C]">{opt.meaningVi}</span>
                </button>
              ))}
            </div>
          </div>
        ) : mode === "word_builder" && currentWord ? (
          <div className="space-y-5 text-center">
            <div className="h-4 rounded-full bg-[#E5E5E5] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#58CC02] transition-all"
                style={{ width: `${((roundIdx + 1) / gameWords.length) * 100}%` }}
              />
            </div>

            <div className="flex flex-col items-center gap-2">
              <VocabIllustration illustrationKey={currentWord.illustrationKey} word={currentWord.word} className="w-24 h-24" />
              <div className="font-kid text-2xl font-bold">{currentWord.meaningVi}</div>
              <button
                type="button"
                onClick={() => speakEnglishGb(currentWord.word, 0.9)}
                className="text-xs font-bold text-[#1899D6] inline-flex items-center gap-1 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" /> Nghe gợi ý phát âm
              </button>
            </div>

            <div className="flex items-center justify-center gap-2 flex-wrap">
              {currentWord.word.split("").map((_, idx) => (
                <span
                  key={idx}
                  className="font-kid w-11 h-12 rounded-xl border-2 flex items-center justify-center text-2xl font-bold uppercase"
                  style={{
                    borderColor: selectedTileKeys[idx] ? "#1CB0F6" : "#E5E5E5",
                    backgroundColor: selectedTileKeys[idx] ? "#DDF4FF" : "#FAFAFA",
                  }}
                >
                  {selectedTileKeys[idx]?.ch ?? ""}
                </span>
              ))}
            </div>

            {feedback && (
              <div
                role="status"
                aria-live="polite"
                className="text-sm font-bold"
                style={{ color: feedback.tone === "good" ? "#58A700" : "#CC7800" }}
              >
                {feedback.text}
              </div>
            )}

            <div className="flex items-center justify-center gap-2 flex-wrap pt-2">
              {scrambledLetters.map((item) => {
                const used = selectedTileKeys.some((t) => t.key === item.key);
                return (
                  <button
                    key={item.key}
                    type="button"
                    disabled={used || isAdvancing}
                    onClick={() => handleWordBuilderLetter(item)}
                    className={`font-kid duo-key w-12 h-12 rounded-2xl text-xl font-bold uppercase cursor-pointer ${
                      used ? "opacity-30 cursor-not-allowed" : ""
                    }`}
                  >
                    {item.ch}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedTileKeys([]);
                setFeedback(null);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#777777] hover:text-[#3C3C3C] cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
              Xóa ghép lại
            </button>
          </div>
        ) : mode === "read_match" && currentWord && readStatement ? (
          <div className="space-y-6 text-center">
            <div className="h-4 rounded-full bg-[#E5E5E5] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#58CC02] transition-all"
                style={{ width: `${((roundIdx + 1) / gameWords.length) * 100}%` }}
              />
            </div>

            <div className="duo-tile rounded-3xl p-6 flex flex-col items-center gap-4">
              <VocabIllustration illustrationKey={currentWord.illustrationKey} word={currentWord.word} className="w-28 h-28" />
              <div className="font-kid text-3xl font-bold text-[#3C3C3C]">{readStatement.sentence}</div>
            </div>

            {feedback && (
              <div
                role="status"
                aria-live="polite"
                className="text-sm font-bold"
                style={{ color: feedback.tone === "good" ? "#58A700" : "#CC7800" }}
              >
                {feedback.text}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <button
                type="button"
                disabled={isAdvancing}
                onClick={() => handleReadMatchAnswer(true)}
                className="font-kid duo-btn duo-btn-green py-4 rounded-2xl text-xl font-bold cursor-pointer disabled:opacity-70"
              >
                YES (ĐÚNG)
              </button>
              <button
                type="button"
                disabled={isAdvancing}
                onClick={() => handleReadMatchAnswer(false)}
                className="font-kid duo-btn duo-btn-gold py-4 rounded-2xl text-xl font-bold cursor-pointer disabled:opacity-70"
              >
                NO (SAI)
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-3xl p-6 border-2 border-[#E5E5E5] text-center space-y-5">
            <h2 className="font-kid text-2xl font-bold">Luyện nói Speaking YLE (tối đa 30 giây)</h2>
            <p className="text-sm text-[#475467]">
              Con hãy bấm nút ghi âm và nói to 2 câu tiếng Anh giới thiệu từ mới trong <strong>{activeUnit?.title}</strong> nhé!
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {gameWords.slice(0, 4).map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => speakEnglishGb(w.exampleSentence, 0.9)}
                  className="px-3 py-1.5 rounded-full bg-[#DDF4FF] text-[#1899D6] text-xs font-bold cursor-pointer"
                >
                  {w.word}
                </button>
              ))}
            </div>

            {speakingSubmitted ? (
              <div className="p-4 rounded-2xl bg-[#D7FFB8] text-[#58A700] font-kid text-lg font-bold">
                Đã gửi bài ghi âm tới cô giáo! Cô sẽ nghe và tặng sao cho con nhé!
              </div>
            ) : (
              <div className="space-y-4">
                <div className="font-mono text-2xl font-bold tabular-nums text-[#3C3C3C]">
                  00:{String(recSeconds).padStart(2, "0")} / 00:30
                </div>

                {!recording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="font-kid duo-btn duo-btn-blue inline-flex items-center gap-2 px-6 py-4 rounded-2xl text-base font-bold cursor-pointer"
                  >
                    <Mic className="w-5 h-5" />
                    BẮT ĐẦU GHI ÂM
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="font-kid inline-flex items-center gap-2 px-6 py-4 rounded-2xl text-base font-bold bg-[#FF4B4B] text-white cursor-pointer"
                  >
                    <Square className="w-5 h-5 fill-white" />
                    DỪNG GHI ÂM
                  </button>
                )}

                {audioDataUrl && (
                  <div className="pt-2 flex flex-col items-center gap-3">
                    <audio controls src={audioDataUrl} />
                  </div>
                )}

                {feedback && <div className="text-xs font-bold text-[#CC7800]">{feedback.text}</div>}

                <div>
                  <button
                    type="button"
                    disabled={!audioDataUrl || speakingSubmitting}
                    onClick={submitSpeaking}
                    className="font-kid duo-btn duo-btn-green px-6 py-3 rounded-2xl text-sm font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {speakingSubmitting ? "ĐANG GỬI..." : "NỘP BÀI GHI ÂM CHO CÔ GIÁO"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
