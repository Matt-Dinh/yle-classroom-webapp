"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Copy, ListChecks, Pencil, Printer, Save } from "lucide-react";
import type { LessonFilters, LessonInput, LessonPlan } from "@/lib/lesson-plans";
import { YLE_LEVEL_META, type YleLevel } from "@/lib/shields";
import { formatDateVi } from "@/lib/utils";
import { emptyWorksheet, worksheetSchema, type Worksheet } from "@/lib/worksheet";
import { WorksheetEditor } from "./worksheet-editor";
import { LessonDocument } from "./lesson-document";

const field = "w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm text-ink";
const label = "block space-y-1 text-sm font-medium text-ink-strong";
const secondaryButton = "inline-flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm font-semibold text-ink-strong hover:bg-page disabled:opacity-60";
const primaryButton = "ss-button ss-button-primary";

const sections = [
  { name: "objectives", label: "Mục tiêu", rows: 2 },
  { name: "outline", label: "Dàn ý", rows: 7 },
  { name: "activities", label: "Hoạt động", rows: 4 },
  { name: "notes", label: "Ghi chú", rows: 2 },
] as const;

type Draft = ReturnType<typeof makeDraft>;
type Status = { kind: "notice" | "error" | "conflict"; message: string };

function makeDraft(lesson?: LessonPlan, prefill?: LessonFilters) {
  return {
    program: lesson?.program ?? prefill?.program ?? (prefill?.grade ? "global_success" : "cambridge_yle"),
    yleLevel: lesson?.program === "cambridge_yle" ? lesson.yleLevel : prefill?.yleLevel ?? "starters",
    unitId: lesson?.program === "cambridge_yle" ? lesson.unitId ?? "" : "",
    grade: lesson?.program === "global_success" ? lesson.grade : prefill?.grade ?? 1,
    unitLabel: lesson?.program === "global_success" ? lesson.unitLabel : "",
    title: lesson?.title ?? "",
    topic: lesson?.topic ?? "",
    objectives: lesson?.objectives ?? "",
    outline: lesson?.outline ?? "",
    activities: lesson?.activities ?? "",
    notes: lesson?.notes ?? "",
    durationMinutes: String(lesson?.durationMinutes ?? ""),
    classId: lesson?.classId ?? prefill?.classId ?? "",
    plannedDate: lesson?.plannedDate ?? prefill?.plannedDate ?? "",
    worksheet: lesson?.worksheet ?? emptyWorksheet,
  };
}

function makePayload(draft: Draft): LessonInput {
  const common = {
    title: draft.title,
    topic: draft.topic,
    objectives: draft.objectives,
    outline: draft.outline,
    activities: draft.activities,
    notes: draft.notes,
    durationMinutes: draft.durationMinutes ? Number(draft.durationMinutes) : null,
    classId: draft.classId || null,
    plannedDate: draft.plannedDate || null,
  };
  if (draft.program === "global_success") {
    return { ...common, program: draft.program, grade: draft.grade, unitLabel: draft.unitLabel };
  }
  return { ...common, program: draft.program, yleLevel: draft.yleLevel, unitId: draft.unitId || null };
}

export function LessonEditor({
  lesson,
  prefill,
  classes,
  units,
}: {
  lesson?: LessonPlan;
  prefill?: LessonFilters;
  classes: { id: string; name: string }[];
  units: { id: string; title: string; yleLevel: YleLevel }[];
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(lesson);
  const [draft, setDraft] = useState(() => makeDraft(lesson, prefill));
  const [editing, setEditing] = useState(!lesson);
  const [editingWord, setEditingWord] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<Status | null>(null);

  function change<K extends keyof Draft>(name: K, value: Draft[K]) {
    setDraft((previous) => ({ ...previous, [name]: value }));
  }

  function startEditing() {
    setDraft(makeDraft(saved));
    setStatus(null);
    setEditing(true);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const worksheet = worksheetSchema.safeParse(draft.worksheet);
    if (!worksheet.success) {
      const issue = worksheet.error.issues[0];
      const position = issue?.path[1];
      const message = issue?.message ?? "Kiểm tra lại nội dung phiếu bài tập.";
      setStatus({ kind: "error", message: typeof position === "number" ? `Câu ${position + 1} · ${message}` : message });
      return;
    }
    setBusy(true);
    setStatus(null);
    let navigating = false;

    try {
      const payload = { ...makePayload(draft), worksheet: worksheet.data };
      const response = await fetch(saved ? `/api/lesson-plans/${saved.id}` : "/api/lesson-plans", {
        method: saved ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(saved ? { ...payload, revision: saved.revision } : payload),
      });
      const result = await response.json() as { lesson?: LessonPlan; error?: string };
      if (!response.ok || !result.lesson) {
        setStatus({ kind: response.status === 409 ? "conflict" : "error", message: result.error || "Không thể lưu giáo án." });
        return;
      }

      if (!saved) {
        router.replace(`/library/lessons/${result.lesson.id}`);
        navigating = true;
        return;
      }

      setSaved(result.lesson);
      setEditing(false);
      setStatus({ kind: "notice", message: "Đã lưu giáo án." });
    } catch {
      setStatus({ kind: "error", message: "Chưa nhận được xác nhận lưu. Nội dung bạn đang nhập vẫn còn trên trang." });
    } finally {
      if (!navigating) setBusy(false);
    }
  }

  async function duplicate() {
    if (!saved || busy) return;
    setBusy(true);
    setStatus(null);
    let navigating = false;

    try {
      const response = await fetch(`/api/lesson-plans/${saved.id}/duplicate`, { method: "POST" });
      const result = await response.json() as { lesson?: LessonPlan; error?: string };
      if (!response.ok || !result.lesson) {
        setStatus({ kind: "error", message: result.error || "Không thể nhân bản giáo án." });
        return;
      }
      router.push(`/library/lessons/${result.lesson.id}`);
      navigating = true;
    } catch {
      setStatus({ kind: "error", message: "Chưa nhận được xác nhận nhân bản. Bạn có thể kiểm tra trong kho giáo án." });
    } finally {
      if (!navigating) setBusy(false);
    }
  }

  const feedback = status ? (
    <div
      role={status.kind === "notice" ? "status" : "alert"}
      className={status.kind === "notice" ? "rounded-lg bg-good-soft p-3 text-sm text-good-ink" : "rounded-lg border border-danger-line bg-danger-soft p-3 text-sm text-danger-ink"}
    >
      <p>{status.message}</p>
      {status.kind === "conflict" && saved && (
        <Link href={`/library/lessons/${saved.id}`} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block font-semibold underline">
          Mở bản đã lưu trong tab mới
        </Link>
      )}
    </div>
  ) : null;

  function editWorksheet(update: (previous: Worksheet) => Worksheet) {
    setDraft((previous) => ({ ...previous, worksheet: update(previous.worksheet) }));
  }

  return (
    <div className={saved?.documentName && !editing ? "space-y-3" : "space-y-5"}>
      <header>
        <Link href="/library/lessons" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-hover hover:underline">
          <ArrowLeft className="size-4" aria-hidden="true" /> Giáo án
        </Link>
        <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
          <h1 className="min-w-0 break-words text-2xl font-bold heading-display text-ink">
            {saved ? editing ? "Sửa giáo án" : saved.title : "Tạo giáo án"}
          </h1>
          {saved && !editing && !editingWord && (
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={duplicate} disabled={busy} className={secondaryButton}>
                <Copy className="size-4" aria-hidden="true" /> {busy ? "Đang nhân bản…" : "Nhân bản"}
              </button>
              <button type="button" onClick={startEditing} disabled={busy} className={primaryButton}>
                <Pencil className="size-4" aria-hidden="true" /> {saved.documentName ? "Sửa thông tin" : "Sửa giáo án"}
              </button>
            </div>
          )}
        </div>
      </header>

      {editing ? (
        <form onSubmit={save} aria-busy={busy} className="space-y-4">
          <fieldset disabled={busy} className="space-y-4">
            <section className="rounded-xl border border-line bg-surface p-4 shadow-paper sm:p-5" aria-labelledby="lesson-details-title">
              <h2 id="lesson-details-title" className="mb-3 text-base font-bold text-ink">Thông tin bài dạy</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={label}>
                  <span>Tên giáo án</span>
                  <input className={field} value={draft.title} onChange={(event) => change("title", event.currentTarget.value)} required maxLength={200} />
                </label>
                <label className={label}>
                  <span>Chủ đề</span>
                  <input className={field} value={draft.topic} onChange={(event) => change("topic", event.currentTarget.value)} required maxLength={200} />
                </label>
                <label className={label}>
                  <span>Chương trình</span>
                  <select className={field} value={draft.program} onChange={(event) => change("program", event.currentTarget.value as Draft["program"])}>
                    <option value="cambridge_yle">Cambridge YLE</option>
                    <option value="global_success">Tiếng Anh tiểu học · Global Success</option>
                  </select>
                </label>
                {draft.program === "cambridge_yle" ? (
                  <>
                    <label className={label}>
                      <span>Cấp độ Cambridge</span>
                      <select
                        className={field}
                        value={draft.yleLevel}
                        onChange={(event) => {
                          const yleLevel = event.currentTarget.value as YleLevel;
                          setDraft((previous) => ({ ...previous, yleLevel, unitId: "" }));
                        }}
                      >
                        {Object.entries(YLE_LEVEL_META).map(([value, meta]) => <option key={value} value={value}>{meta.label}</option>)}
                      </select>
                    </label>
                    <label className={label}>
                      <span>Unit trong Kho Học liệu</span>
                      <select className={field} value={draft.unitId} onChange={(event) => change("unitId", event.currentTarget.value)}>
                        <option value="">Chưa gắn Unit</option>
                        {units.filter((unit) => unit.yleLevel === draft.yleLevel).map((unit) => (
                          <option key={unit.id} value={unit.id}>{unit.title}</option>
                        ))}
                      </select>
                    </label>
                  </>
                ) : (
                  <>
                    <label className={label}>
                      <span>Khối trong sách</span>
                      <select className={field} value={draft.grade} onChange={(event) => change("grade", Number(event.currentTarget.value))}>
                        {[1, 2, 3, 4, 5].map((grade) => <option key={grade} value={grade}>Khối {grade}</option>)}
                      </select>
                    </label>
                    <label className={label}>
                      <span>Unit hoặc tên bài</span>
                      <input className={field} value={draft.unitLabel} onChange={(event) => change("unitLabel", event.currentTarget.value)} required maxLength={200} />
                    </label>
                  </>
                )}
                <label className={label}>
                  <span>Thời lượng (phút)</span>
                  <input className={field} type="number" min={1} max={1440} value={draft.durationMinutes} onChange={(event) => change("durationMinutes", event.currentTarget.value)} />
                </label>
                <label className={label}>
                  <span>Lớp dạy</span>
                  <select className={field} value={draft.classId} onChange={(event) => change("classId", event.currentTarget.value)}>
                    <option value="">Chưa gắn lớp</option>
                    {classes.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
                  </select>
                </label>
                <label className={label}>
                  <span>Ngày dạy dự kiến</span>
                  <input className={field} type="date" value={draft.plannedDate} onChange={(event) => change("plannedDate", event.currentTarget.value)} />
                </label>
              </div>
            </section>

            <section className="space-y-3 rounded-xl border border-line bg-surface p-4 shadow-paper sm:p-5" aria-labelledby="lesson-content-title">
              <div>
                <h2 id="lesson-content-title" className="text-base font-bold text-ink">Nội dung giáo án</h2>
                <p className="mt-1 text-sm text-ink-soft">Bạn có thể dán nội dung từ Word hoặc PDF vào từng phần.</p>
              </div>
              {sections.map((section) => (
                <label key={section.name} className={label}>
                  <span>{section.label}</span>
                  <textarea className={field} rows={section.rows} maxLength={40000} value={draft[section.name]} onChange={(event) => change(section.name, event.currentTarget.value)} />
                </label>
              ))}
            </section>
            <WorksheetEditor value={draft.worksheet} onChange={editWorksheet} lesson={makePayload(draft)} />
          </fieldset>

          {feedback}
          <div className="flex flex-wrap items-center gap-2">
            <button type="submit" disabled={busy} className={primaryButton}>
              <Save className="size-4" aria-hidden="true" /> {busy ? "Đang lưu…" : "Lưu giáo án"}
            </button>
            {saved && (
              <button type="button" disabled={busy} onClick={() => { setEditing(false); setStatus(null); }} className={secondaryButton}>
                Hủy chỉnh sửa
              </button>
            )}
          </div>
        </form>
      ) : saved && (
        <>
          {feedback}
          {saved.documentName && (
            <LessonDocument key={saved.id} lesson={saved} filename={saved.documentName}
              editing={editingWord} setEditing={setEditingWord} onSaved={setSaved} />
          )}
          <LessonDetail lesson={saved} classes={classes} units={units} />
        </>
      )}
    </div>
  );
}

function LessonDetail({ lesson, classes, units }: { lesson: LessonPlan; classes: { id: string; name: string }[]; units: { id: string; title: string }[] }) {
  const className = classes.find((item) => lesson.classId === item.id)?.name;
  const program = lesson.program === "cambridge_yle"
    ? `Cambridge YLE · ${YLE_LEVEL_META[lesson.yleLevel].label}`
    : `Global Success · Khối ${lesson.grade}`;
  const unitName = lesson.program === "cambridge_yle" ? units.find(({ id }) => id === lesson.unitId)?.title : lesson.unitLabel;
  const filledSections = sections.filter(({ name }) => lesson[name].trim());
  const details = [
    { title: "Chương trình", value: program },
    { title: "Chủ đề", value: lesson.topic },
    { title: "Unit hoặc bài", value: unitName },
    { title: "Thời lượng", value: lesson.durationMinutes ? `${lesson.durationMinutes} phút` : null },
    { title: "Lớp dạy", value: className },
    { title: "Ngày dạy dự kiến", value: lesson.plannedDate ? formatDateVi(lesson.plannedDate) : null },
  ];

  return (
    <>
      <dl className="grid gap-3 rounded-xl border border-line bg-surface p-4 shadow-paper sm:grid-cols-2 sm:p-5">
        {details.filter(({ value }) => value).map(({ title, value }) => (
          <div key={title} className="min-w-0">
            <dt className="text-xs font-semibold text-ink-muted">{title}</dt>
            <dd className="mt-0.5 break-words text-sm font-medium text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      {(!lesson.documentName || filledSections.length > 0) && (
        <div className="space-y-5 rounded-xl border border-line bg-surface p-4 shadow-paper sm:p-5">
          {filledSections.length ? filledSections.map((section) => (
            <section key={section.name}>
              <h2 className="font-bold text-ink">{section.label}</h2>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink-strong">{lesson[section.name]}</p>
            </section>
          )) : <p className="text-sm text-ink-soft">Chưa có nội dung. Mở phần sửa để thêm dàn ý và hoạt động.</p>}
        </div>
      )}
      <section aria-labelledby="lesson-worksheet-title" className="space-y-3 rounded-xl border border-line bg-surface p-4 shadow-paper sm:p-5">
        <div>
          <h2 id="lesson-worksheet-title" className="font-bold text-ink">Phiếu bài tập</h2>
          <p className="mt-1 text-sm text-ink-soft">{lesson.worksheet.questions.length > 0
            ? `${lesson.worksheet.questions.length} câu đã lưu`
            : "Chưa có câu hỏi. Mở phần sửa giáo án để soạn phiếu."}</p>
        </div>
        {lesson.worksheet.questions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <Link href={`/library/lessons/${lesson.id}/worksheet`} prefetch={false} className={primaryButton}>
              <Printer className="size-4" aria-hidden="true" /> In phiếu A4
            </Link>
            <Link href={`/library/lessons/${lesson.id}/answers`} prefetch={false} className={secondaryButton}>
              <ListChecks className="size-4" aria-hidden="true" /> Xem đáp án
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
