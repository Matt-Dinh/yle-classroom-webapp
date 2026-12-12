"use client";

import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { FilePicker } from "@/components/ui/file-picker";
import { Button, Progress, TextField } from "@/components/ui/sunny";
import type { LessonFilters } from "@/lib/lesson-plans";
import { acceptedLessonFiles, fileIssue } from "@/lib/lesson-files";
import { YLE_LEVEL_META } from "@/lib/shields";

type Item = { file: File; error?: string | null; id?: string };

export function LessonUpload({ classes, filters }: {
  classes: { id: string; name: string }[];
  filters: LessonFilters;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const done = items.filter((item) => item.id).length;
  const level = filters.grade ?? filters.yleLevel ?? (filters.program === "global_success" ? 1 : "starters");

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const selection = String(fields.get("level"));
    const grade = Number(selection);
    const batch = [...items];
    setBusy(true);
    for (const [index, item] of batch.entries()) {
      if (item.id || fileIssue(item.file)) continue;
      const form = new FormData();
      form.set("file", item.file);
      form.set("program", grade ? "global_success" : "cambridge_yle");
      form.set(grade ? "grade" : "yleLevel", selection);
      for (const key of ["topic", "classId", "plannedDate"]) {
        const value = String(fields.get(key) ?? "").trim();
        if (value) form.set(key, value);
      }
      try {
        const response = await fetch("/api/lesson-plans/upload", { method: "POST", body: form });
        const result = await response.json();
        batch[index] = response.ok && result.lesson?.id
          ? { file: item.file, id: result.lesson.id }
          : { file: item.file, error: result.error ?? "Không thể tải lên." };
      } catch {
        batch[index] = { file: item.file, error: "Chưa nhận được xác nhận. Kiểm tra kho trước khi thử lại." };
      }
      setItems([...batch]);
    }
    setBusy(false);
    if (batch.every((item) => item.id)) {
      dialog.current?.close();
      if (batch.length === 1) router.push(`/library/lessons/${batch[0].id}`);
      else router.push("/library/lessons");
    }
    if (batch.some((item) => item.id)) router.refresh();
  }

  return (
    <>
      <Button tone="secondary" onClick={() => { setItems([]); dialog.current?.showModal(); }}>
        <Upload className="size-4" aria-hidden /> Tải tài liệu lên
      </Button>
      <dialog ref={dialog} aria-labelledby="upload-title" onCancel={(event) => { if (busy) event.preventDefault(); }}
        className="m-auto max-h-[90dvh] w-full max-w-xl rounded-panel bg-surface p-5 text-ink shadow-paper backdrop:bg-night/50">
        <form onSubmit={upload} className="grid gap-4">
          <div>
            <h2 id="upload-title" className="heading-display text-2xl font-bold">Tải tài liệu lên</h2>
            <p className="text-sm text-ink-soft">Mỗi tệp tạo một giáo án theo tên tệp. Bạn có thể sửa trực tiếp tệp DOCX. Các định dạng khác chỉ hỗ trợ xem.</p>
          </div>
          <FilePicker accept={acceptedLessonFiles} disabled={busy} selectedCount={items.length}
            hint="DOC, DOCX, PPT, PPTX, PDF, XLSX, TXT, JPG, PNG, WebP · Tối đa 25 MB/tệp"
            onSelect={(files) => setItems(files.map((file) => ({ file, error: fileIssue(file) })))} />
          {items.length > 0 && (
            <ul className="max-h-32 space-y-1 overflow-auto text-sm" aria-live="polite">
              {items.map(({ file, id, error }, index) => (
                <li key={index} className="break-words">
                  {file.name} {id && <span className="font-semibold text-good-ink">· Đã lưu</span>}
                  {error && <span className="font-semibold text-danger-ink">· {error}</span>}
                </li>
              ))}
            </ul>
          )}
          <fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-semibold text-ink-strong">Chương trình và cấp độ
              <select name="level" defaultValue={level} className="ss-field min-w-0 font-normal">
                <optgroup label="Cambridge YLE">
                  {Object.entries(YLE_LEVEL_META).map(([key, meta]) => <option value={key} key={key}>{meta.short}</option>)}
                </optgroup>
                <optgroup label="Global Success">
                  {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>Global Success · Khối {n}</option>)}
                </optgroup>
              </select>
            </label>
            <TextField id="upload-topic" name="topic" label="Chủ đề" maxLength={200} placeholder="Mặc định theo tên tệp" />
            <label className="grid gap-1.5 text-sm font-semibold text-ink-strong">Lớp dạy
              <select name="classId" defaultValue={filters.classId} className="ss-field min-w-0 font-normal">
                <option value="">Chưa gắn lớp</option>
                {classes.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
            <TextField id="upload-date" name="plannedDate" type="date" label="Ngày dạy dự kiến" defaultValue={filters.plannedDate} />
          </fieldset>
          {busy && <Progress value={done} max={items.length} label="Đã lưu" />}
          <div className="flex justify-end gap-3 pb-1">
            <Button tone="secondary" disabled={busy} onClick={() => dialog.current?.close()}>Đóng</Button>
            <Button type="submit" disabled={busy || !items.some(({ id, file }) => !id && !fileIssue(file))}>
              {busy ? "Đang tải lên…" : "Lưu vào kho"}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
