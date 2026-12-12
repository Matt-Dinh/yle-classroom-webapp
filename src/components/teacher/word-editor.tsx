"use client";

import { useEffect, useRef, useState } from "react";
import { DocxEditor, type DocxEditorRef } from "@eigenpal/docx-editor-react";
import "@eigenpal/docx-editor-react/styles.css";
import { MoveHorizontal, Pencil, Save } from "lucide-react";
import { Button } from "@/components/ui/sunny";
import { FullscreenActions } from "@/components/ui/fullscreen-panel";
import type { LessonPlan } from "@/lib/lesson-plans";
import type { DocumentProps } from "./lesson-document";
import styles from "./word-editor.module.css";

const vietnamese = {
  editor: {
    editing: "Chỉnh sửa", editingDescription: "Sửa trực tiếp tài liệu",
    suggesting: "Đề xuất", suggestingDescription: "Ghi nhận thay đổi dưới dạng đề xuất",
    viewing: "Chỉ xem", viewingDescription: "Đọc tài liệu", failedToParse: "Không đọc được tệp Word",
  },
  common: { cancel: "Hủy", close: "Đóng", save: "Lưu", apply: "Áp dụng", insert: "Chèn", delete: "Xóa" },
  toolbar: {
    file: "Tệp", format: "Định dạng", insert: "Chèn", save: "Lưu", print: "In", pageSetup: "Thiết lập trang",
    image: "Hình ảnh", table: "Bảng", break: "Ngắt", pageBreak: "Ngắt trang", symbol: "Ký hiệu",
    tableOfContents: "Mục lục", watermark: "Hình mờ",
  },
  formattingBar: {
    undo: "Hoàn tác", redo: "Làm lại", bold: "In đậm", italic: "In nghiêng", underline: "Gạch chân",
    boldShortcut: "In đậm (Ctrl+B)", italicShortcut: "In nghiêng (Ctrl+I)", underlineShortcut: "Gạch chân (Ctrl+U)",
    undoShortcut: "Hoàn tác (Ctrl+Z)", redoShortcut: "Làm lại (Ctrl+Y)", strikethrough: "Gạch ngang",
    fontColor: "Màu chữ", highlightColor: "Tô sáng", clearFormatting: "Xóa định dạng",
  },
  alignment: { alignLeft: "Căn trái", center: "Căn giữa", alignRight: "Căn phải", justify: "Căn đều" },
  lists: { bulletList: "Danh sách dấu đầu dòng", numberedList: "Danh sách đánh số" },
};

type Props = Omit<DocumentProps, "onSaved"> & {
  data: ArrayBuffer;
  url: string;
  onCommit: (lesson: LessonPlan, buffer: ArrayBuffer) => void;
};

export default function WordEditor({ data, url, filename, lesson, editing, setEditing, onCommit }: Props) {
  const editor = useRef<DocxEditorRef>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [fit, setFit] = useState(true);

  useEffect(() => {
    const host = viewport.current;
    if (!host) return;
    let lastWidth = 0;
    function resize() {
      const page = host?.querySelector<HTMLElement>(".layout-page");
      if (!host || !page?.offsetWidth || !editor.current) return;
      const width = host.clientWidth;
      if (lastWidth === width) return;
      lastWidth = width;
      // offsetWidth excludes the editor's CSS zoom transform and respects landscape pages.
      const scale = Math.min(3, (width - 44) / page.offsetWidth);
      editor.current.setZoom(fit ? scale : 1);
      ready.disconnect();
    }
    const ready = new MutationObserver(resize);
    ready.observe(host, { childList: true, subtree: true });
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    return () => {
      ready.disconnect();
      observer.disconnect();
    };
  }, [editing, fit]);

  useEffect(() => {
    if (!editing) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = true;
    }
    function confirmNavigation(event: MouseEvent) {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || !(event.target instanceof Element)) return;
      const link = event.target.closest("a[href]:not([download]):not([target])");
      if (link && !window.confirm("Rời trang và bỏ các thay đổi chưa lưu trong Word?")) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", confirmNavigation, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", confirmNavigation, true);
    };
  }, [editing]);

  async function save(buffer?: ArrayBuffer) {
    if (!editing || saving.current) return;
    saving.current = true;
    setBusy(true);
    setError("");
    try {
      const bytes = buffer ?? await editor.current?.save();
      if (!bytes) throw new Error();
      const form = new FormData();
      form.set("revision", String(lesson.revision));
      form.set("file", new Blob([bytes]), filename);
      const response = await fetch(url, { method: "PATCH", body: form });
      const result = await response.json();
      if (!response.ok || !result.lesson) {
        setError(result.error || "Không thể lưu tài liệu.");
        return;
      }
      onCommit(result.lesson, bytes);
      setEditing(false);
      setSaved(true);
    } catch {
      setError("Chưa lưu được tài liệu. Hãy thử lại hoặc tải bản đang sửa về máy.");
    } finally {
      setBusy(false);
      saving.current = false;
    }
  }

  async function downloadDraft() {
    try {
      const bytes = await editor.current?.save();
      if (!bytes) throw new Error();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([bytes]));
      link.download = filename;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10000);
    } catch {
      setError("Không xuất được bản đang sửa. Hãy sao chép nội dung trước khi rời trang.");
    }
  }

  return (
    <>
      <FullscreenActions>
        {editing ? (
          <div className="flex flex-wrap gap-2">
            {error && <Button tone="secondary" onClick={downloadDraft}>Tải bản đang sửa</Button>}
            <Button tone="secondary" disabled={busy} onClick={() => {
              if (window.confirm("Bỏ các thay đổi chưa lưu?")) { setEditing(false); setError(""); }
            }}>Hủy</Button>
            <Button disabled={busy} onClick={() => save()}>
              <Save className="size-4" aria-hidden /> {busy ? "Đang lưu…" : "Lưu bản Word"}
            </Button>
          </div>
        ) : (
          <>
            <Button tone="secondary" onClick={() => setFit(!fit)}>
              <MoveHorizontal className="size-4" aria-hidden /> {fit ? "Xem ở 100%" : "Vừa chiều rộng"}
            </Button>
            <Button onClick={() => { setEditing(true); setSaved(false); setError(""); }}>
              <Pencil className="size-4" aria-hidden /> Sửa Word
            </Button>
          </>
        )}
      </FullscreenActions>
      {saved && <p role="status" className="bg-good-soft px-3 py-1 text-sm text-good-ink">Đã lưu bản Word mới. Bản gốc vẫn được giữ lại.</p>}
      {error && <p role="alert" className="bg-danger-soft p-3 text-sm text-danger-ink">{error}</p>}
      <div
        ref={viewport}
        data-fit={fit}
        className={`${styles.viewport} h-[calc(100dvh-12rem)] min-h-96 overflow-hidden group-data-[expanded=true]/viewer:min-h-0 group-data-[expanded=true]/viewer:flex-1`}
        inert={busy}
        onKeyDownCapture={(event) => {
          if (editing && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
            event.preventDefault();
            event.stopPropagation();
            void save();
          }
        }}
      >
        <DocxEditor key={editing ? "edit" : "view"} ref={editor} documentBuffer={data}
          documentName={filename} documentNameEditable={false} author="Giáo viên"
          readOnly={!editing} showToolbar={editing} showFileOpen={false} showHelpMenu={false}
          showOutlineButton={false} colorMode="light" i18n={vietnamese}
          onSave={save} onError={() => setError("Không xử lý được tệp Word. Hãy kiểm tra lại tệp gốc.")}
          loadingIndicator={<p role="status" className="p-4">Đang mở Word…</p>} />
      </div>
    </>
  );
}
