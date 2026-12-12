"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { Component, useEffect, useState, type ReactNode } from "react";
import { Download, FileText } from "lucide-react";
import { FullscreenPanel } from "@/components/ui/fullscreen-panel";
import { lessonFileType, type LessonFileType } from "@/lib/lesson-files";
import type { LessonPlan } from "@/lib/lesson-plans";

const loading = () => <p role="status" className="p-5 text-sm text-ink-muted">Đang mở tài liệu…</p>;
const WordEditor = dynamic(() => import("./word-editor"), { ssr: false, loading });
const OfficePreview = dynamic(() => import("./office-preview"), { ssr: false, loading });
const failure = <p role="alert" className="p-4 text-sm text-danger-ink">Không thể xem trực tiếp tệp này. Hãy tải bản gốc về máy để mở.</p>;

class PreviewBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? failure : this.props.children; }
}

export type DocumentProps = {
  lesson: LessonPlan;
  filename: string;
  editing: boolean;
  setEditing: (editing: boolean) => void;
  onSaved: (lesson: LessonPlan) => void;
};

export function LessonDocument(props: DocumentProps) {
  const { filename, lesson, editing } = props;
  const url = `/api/lesson-plans/${lesson.id}/document`;
  const type = lessonFileType(filename);
  return (
    <FullscreenPanel
      title={
        <h2 className="flex min-w-0 items-center gap-2 font-bold">
          <FileText className="size-5 shrink-0 text-brand" aria-hidden />
          <span title={filename} className="truncate">{filename}</span>
        </h2>
      }
      actions={
        <div className="flex shrink-0 gap-2 text-sm font-bold text-brand-hover">
          {type === "docx" && !editing && (
            <a className="inline-flex min-h-11 items-center gap-1 px-1 hover:underline" href={url + "?download"} download>
              <Download className="size-4" aria-hidden /> <span className="hidden sm:inline">Tải bản hiện tại</span>
              <span className="sm:hidden">Hiện tại</span>
            </a>
          )}
          <a className="inline-flex min-h-11 items-center gap-1 px-1 hover:underline" href={url + "?original"} download>
            <Download className="size-4" aria-hidden /> <span className="hidden sm:inline">Tải bản gốc</span>
            <span className="sm:hidden">Gốc</span>
          </a>
        </div>
      }
    >
      {type === "doc" && <p className="px-4 pt-3 text-sm text-ink-muted">Để chỉnh sửa, hãy lưu tệp thành DOCX trong Word rồi tải lên.</p>}
      <PreviewBoundary>
        {!type ? failure : type === "pdf" ? (
          <iframe src={url} title={filename} className="h-[78dvh] min-h-0 w-full border-0 group-data-[expanded=true]/viewer:flex-1" />
        ) : ["jpg", "jpeg", "png", "webp"].includes(type) ? (
          <Image unoptimized src={url} alt={filename} width={1200} height={900} className="mx-auto h-auto max-h-[78dvh] min-h-0 w-auto object-contain group-data-[expanded=true]/viewer:max-h-none group-data-[expanded=true]/viewer:w-full group-data-[expanded=true]/viewer:flex-1" />
        ) : <FileContent {...props} url={url} type={type} />}
      </PreviewBoundary>
    </FullscreenPanel>
  );
}

function FileContent({ url, type, ...props }: DocumentProps & { url: string; type: LessonFileType }) {
  const [data, setData] = useState<ArrayBuffer | null>();
  useEffect(() => {
    const controller = new AbortController();
    fetch(url, { signal: controller.signal, cache: "no-store" })
      .then((response) => response.ok ? response.arrayBuffer() : null)
      .then((buffer) => { if (!controller.signal.aborted) setData(buffer); })
      .catch(() => { if (!controller.signal.aborted) setData(null); });
    return () => controller.abort();
  }, [url]);

  if (data === undefined) return loading();
  if (!data) return failure;
  if (type === "txt") return <pre className="max-h-[78dvh] overflow-auto whitespace-pre-wrap break-words p-4 font-sans group-data-[expanded=true]/viewer:max-h-none">{new TextDecoder().decode(data)}</pre>;
  if (type === "docx") {
    return <WordEditor {...props} data={data} url={url} onCommit={(lesson, bytes) => { setData(bytes); props.onSaved(lesson); }} />;
  }
  return <OfficePreview data={data} type={type} />;
}
