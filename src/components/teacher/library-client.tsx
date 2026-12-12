"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Presentation,
  Plus,
  Upload,
  Printer,
  BookOpen,
  NotebookPen,
  X,
} from "lucide-react";
import type { VocabItem, YleUnit } from "@/lib/db/types";
import type { YleLevel } from "@/lib/shields";
import { PronounceButtons, YleLevelBadge } from "@/components/ui/badges";
import { VocabIllustration } from "@/components/illustrations";

type UnitWithItems = YleUnit & { vocab: VocabItem[] };

export function LibraryClient({
  initialUnits,
  isTeacher,
}: {
  initialUnits: UnitWithItems[];
  isTeacher: boolean;
}) {
  const router = useRouter();
  const [units, setUnits] = useState(initialUnits);
  const [levelFilter, setLevelFilter] = useState<"all" | YleLevel>("all");
  const [activeUnitId, setActiveUnitId] = useState<string>(initialUnits[0]?.id ?? "");
  const [modal, setModal] = useState<"none" | "unit" | "vocab" | "csv">("none");
  const [toast, setToast] = useState<string | null>(null);

  // Create Unit form
  const [uLevel, setULevel] = useState<YleLevel>("starters");
  const [uNumber, setUNumber] = useState(6);
  const [uTitle, setUTitle] = useState("");
  const [uTopic, setUTopic] = useState("");
  const [uGrammar, setUGrammar] = useState("");
  const [uObjectives, setUObjectives] = useState("");

  // Add Vocab form
  const [vWord, setVWord] = useState("");
  const [vIpa, setVIpa] = useState("");
  const [vMeaning, setVMeaning] = useState("");
  const [vSentence, setVSentence] = useState("");

  // CSV Vocab Import
  const [csvText, setCsvText] = useState(
    "word,ipa,meaning_vi,example_sentence\ntiger,/ˈtaɪ.ɡər/,Con hổ,The tiger has orange and black stripes.\nzebra,/ˈzeb.rə/,Ngựa vằn,A zebra runs very fast on the grass."
  );

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((p) => (p === msg ? null : p)), 3000);
  }

  const filteredUnits = useMemo(
    () => units.filter((u) => levelFilter === "all" || u.yleLevel === levelFilter),
    [units, levelFilter]
  );

  const activeUnit = useMemo(
    () => units.find((u) => u.id === activeUnitId) ?? filteredUnits[0],
    [units, activeUnitId, filteredUnits]
  );

  async function refreshUnitVocab(unitId: string) {
    const res = await fetch(`/api/library?unitId=${encodeURIComponent(unitId)}`);
    const data = await res.json();
    if (res.ok && data.unit) {
      setUnits((prev) =>
        prev.map((u) => (u.id === unitId ? { ...data.unit, vocab: data.vocab } : u))
      );
    }
  }

  async function handleCreateUnit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/library", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_unit",
        yleLevel: uLevel,
        unitNumber: uNumber,
        title: uTitle,
        topic: uTopic,
        grammarFocus: uGrammar,
        objectives: uObjectives,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Không thể tạo Unit");
      return;
    }
    const created: UnitWithItems = { ...data.unit, vocab: [] };
    setUnits((prev) => [...prev, created]);
    setActiveUnitId(created.id);
    setUTitle("");
    setUTopic("");
    setUGrammar("");
    setModal("none");
    notify(`Đã thêm ${created.title}`);
    router.refresh();
  }

  async function handleAddVocab(e: React.FormEvent) {
    e.preventDefault();
    if (!activeUnit) return;
    const res = await fetch("/api/library", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "add_vocab",
        unitId: activeUnit.id,
        word: vWord,
        ipa: vIpa,
        meaningVi: vMeaning,
        exampleSentence: vSentence,
      }),
    });
    if (!res.ok) {
      notify("Không thể thêm từ vựng");
      return;
    }
    await refreshUnitVocab(activeUnit.id);
    setVWord("");
    setVIpa("");
    setVMeaning("");
    setVSentence("");
    setModal("none");
    notify("Đã thêm từ vựng vào Flashcard Unit");
    router.refresh();
  }

  async function handleImportCsv(e: React.FormEvent) {
    e.preventDefault();
    if (!activeUnit) return;
    const res = await fetch("/api/library", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "import_vocab_csv",
        unitId: activeUnit.id,
        csvText,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Lỗi import CSV");
      return;
    }
    await refreshUnitVocab(activeUnit.id);
    setModal("none");
    notify(`Đã nhập hàng loạt ${data.added} từ vựng từ CSV`);
    router.refresh();
  }

  return (
    <div className="space-y-5">
      {toast && (
        <div className="no-print fixed bottom-20 lg:bottom-6 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#101828] text-white text-xs font-medium shadow-lg">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold heading-tight text-[#101828]">
            Kho Học liệu & Giáo trình Cambridge YLE
          </h1>
          <p className="text-xs text-[#667085] mt-0.5">
            Chuẩn 3 cấp độ Starters · Movers · Flyers · Phát âm Anh-Anh (en-GB) · Hỗ trợ trình chiếu & in PDF offline.
          </p>
        </div>

        {isTeacher && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/library/lessons"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#C7D2FE] bg-[#EEF2FF] px-3 py-2 text-xs font-semibold text-[#4338CA] hover:bg-[#E0E7FF]"
            >
              <NotebookPen className="size-3.5" aria-hidden="true" />
              Giáo án
            </Link>
            <button
              type="button"
              onClick={() => setModal("unit")}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-[#D0D5DD] text-[#344054] hover:bg-[#F9FAFB] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm Unit
            </button>
            <button
              type="button"
              onClick={() => setModal("csv")}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-[#D0D5DD] text-[#344054] hover:bg-[#F9FAFB] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Import Từ vựng CSV
            </button>
            <button
              type="button"
              onClick={() => setModal("vocab")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#4F46E5] text-white hover:bg-[#4338CA] cursor-pointer shadow-u-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm Flashcard
            </button>
          </div>
        )}
      </div>

      {/* Level Filter Tabs */}
      <div className="no-print flex items-center gap-1.5 overflow-x-auto pb-1">
        {(
          [
            ["all", "Tất cả 3 cấp độ"],
            ["starters", "Pre A1 Starters"],
            ["movers", "A1 Movers"],
            ["flyers", "A2 Flyers"],
          ] as const
        ).map(([lv, label]) => (
          <button
            key={lv}
            type="button"
            onClick={() => setLevelFilter(lv)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap cursor-pointer transition ${
              levelFilter === lv
                ? "bg-[#4F46E5] text-white border-[#4F46E5]"
                : "bg-white text-[#344054] border-[#EAECF0] hover:bg-[#F9FAFB]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Main Split: Curriculum Tree Left + Flashcard Deck Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="no-print lg:col-span-4 space-y-2.5">
          {filteredUnits.map((u) => {
            const active = u.id === activeUnit?.id;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => setActiveUnitId(u.id)}
                className={`w-full text-left rounded-xl p-3.5 border transition cursor-pointer ${
                  active
                    ? "bg-[#EEF2FF]/60 border-[#4F46E5] shadow-u-xs"
                    : "bg-white border-[#EAECF0] hover:border-[#D0D5DD]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <YleLevelBadge level={u.yleLevel} />
                  <span className="text-xs font-medium text-[#667085] tabular-nums">{u.vocab.length} từ</span>
                </div>
                <div className="text-sm font-bold text-[#101828] mt-2">{u.title}</div>
                <div className="text-xs text-[#667085] mt-0.5 truncate">{u.grammarFocus}</div>
              </button>
            );
          })}
        </div>

        {/* Active Unit Detail + Printable Flashcards */}
        {activeUnit && (
          <div className="lg:col-span-8 bg-white border border-[#EAECF0] rounded-2xl p-5 shadow-u-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#EAECF0]">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <YleLevelBadge level={activeUnit.yleLevel} />
                  <span className="text-xs font-medium text-[#667085]">{activeUnit.topic}</span>
                </div>
                <h2 className="text-lg font-bold heading-tight text-[#101828]">{activeUnit.title}</h2>
                <p className="text-xs text-[#475467]">
                  <strong className="text-[#101828]">Ngữ pháp trọng tâm:</strong> {activeUnit.grammarFocus}
                </p>
                {activeUnit.objectives && (
                  <p className="text-xs text-[#667085] vn-body">{activeUnit.objectives}</p>
                )}
              </div>

              <div className="no-print flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white border border-[#D0D5DD] text-[#344054] hover:bg-[#F9FAFB] cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  In PDF Offline
                </button>
                <Link
                  href={`/library/${activeUnit.id}/present`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#4F46E5] text-white hover:bg-[#4338CA] shadow-u-xs"
                >
                  <Presentation className="w-4 h-4" />
                  Trình chiếu trên lớp
                </Link>
              </div>
            </div>

            {activeUnit.vocab.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <BookOpen className="w-8 h-8 text-[#D0D5DD] mx-auto" />
                <p className="text-xs text-[#667085]">Unit này chưa có từ vựng. Hãy thêm Flashcard hoặc Import CSV.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {activeUnit.vocab.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl p-4 border border-[#EAECF0] bg-[#F9FAFB]/50 flex items-start gap-3.5 break-inside-avoid"
                  >
                    <VocabIllustration
                      illustrationKey={item.illustrationKey}
                      word={item.word}
                      className="w-16 h-16 shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-kid text-lg font-bold text-[#101828]">{item.word}</span>
                        <span className="font-mono text-xs text-[#667085]">{item.ipa}</span>
                      </div>
                      <div className="text-xs font-semibold text-[#4F46E5]">{item.meaningVi}</div>
                      <p className="text-xs text-[#475467] vn-body italic">&ldquo;{item.exampleSentence}&rdquo;</p>
                      <div className="no-print pt-1.5">
                        <PronounceButtons text={item.word} compact />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal: Create Unit */}
      {modal === "unit" && (
        <div className="no-print fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Thêm Unit Giáo trình YLE</h3>
              <button type="button" onClick={() => setModal("none")} className="p-1 text-[#667085] cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleCreateUnit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Cấp độ YLE</label>
                  <select value={uLevel} onChange={(e) => setULevel(e.target.value as YleLevel)} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] bg-white">
                    <option value="starters">Pre A1 Starters</option>
                    <option value="movers">A1 Movers</option>
                    <option value="flyers">A2 Flyers</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Số Unit</label>
                  <input type="number" min={1} max={50} value={uNumber} onChange={(e) => setUNumber(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Tiêu đề Unit *</label>
                <input required value={uTitle} onChange={(e) => setUTitle(e.target.value)} placeholder="VD: Unit 6: My Family & Home" className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Chủ đề *</label>
                <input required value={uTopic} onChange={(e) => setUTopic(e.target.value)} placeholder="VD: Family & Rooms" className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Cấu trúc ngữ pháp *</label>
                <input required value={uGrammar} onChange={(e) => setUGrammar(e.target.value)} placeholder="VD: Have got / Has got" className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Mục tiêu 4 kỹ năng</label>
                <input value={uObjectives} onChange={(e) => setUObjectives(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModal("none")} className="px-3.5 py-2 rounded-lg border border-[#D0D5DD] font-semibold cursor-pointer">Hủy</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#4F46E5] text-white font-semibold cursor-pointer">Lưu Unit</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Vocab */}
      {modal === "vocab" && activeUnit && (
        <div className="no-print fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Thêm Flashcard — {activeUnit.title}</h3>
              <button type="button" onClick={() => setModal("none")} className="p-1 text-[#667085] cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleAddVocab} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Từ tiếng Anh *</label>
                  <input required value={vWord} onChange={(e) => setVWord(e.target.value)} placeholder="VD: kangaroo" className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Phiên âm IPA</label>
                  <input value={vIpa} onChange={(e) => setVIpa(e.target.value)} placeholder="/ˌkæŋ.ɡəˈruː/" className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD] font-mono" />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Nghĩa tiếng Việt *</label>
                <input required value={vMeaning} onChange={(e) => setVMeaning(e.target.value)} placeholder="VD: Chuột túi" className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
              </div>
              <div>
                <label className="block font-semibold mb-1">Câu mẫu chuẩn YLE</label>
                <input value={vSentence} onChange={(e) => setVSentence(e.target.value)} placeholder="VD: A kangaroo can jump very high." className="w-full px-3 py-2 rounded-lg border border-[#D0D5DD]" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setModal("none")} className="px-3.5 py-2 rounded-lg border border-[#D0D5DD] font-semibold cursor-pointer">Hủy</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#4F46E5] text-white font-semibold cursor-pointer">Thêm từ</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: CSV Bulk Vocab Import */}
      {modal === "csv" && activeUnit && (
        <div className="no-print fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Import Từ vựng CSV vào {activeUnit.title}</h3>
              <button type="button" onClick={() => setModal("none")} className="p-1 text-[#667085] cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleImportCsv} className="space-y-3 text-xs">
              <p className="text-[#667085]">Định dạng mỗi dòng: <code className="font-mono">word,ipa,meaning_vi,example_sentence</code></p>
              <textarea rows={6} value={csvText} onChange={(e) => setCsvText(e.target.value)} className="w-full p-3 rounded-lg border border-[#D0D5DD] font-mono text-xs" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setModal("none")} className="px-3.5 py-2 rounded-lg border border-[#D0D5DD] font-semibold cursor-pointer">Hủy</button>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#4F46E5] text-white font-semibold cursor-pointer">Import hàng loạt</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
