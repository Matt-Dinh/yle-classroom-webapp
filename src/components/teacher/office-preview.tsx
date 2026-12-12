"use client";

import { useEffect, useRef, useState } from "react";
import { Presentation } from "lucide-react";
import { Button } from "@/components/ui/sunny";
import { FullscreenActions } from "@/components/ui/fullscreen-panel";
import type { LessonFileType } from "@/lib/lesson-files";
import type { Workbook } from "exceljs";

export default function OfficePreview({ type, data }: { type: LessonFileType; data: ArrayBuffer }) {
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [workbook, setWorkbook] = useState<Workbook>();
  const [present, setPresent] = useState<() => void>();

  useEffect(() => {
    const target = document.createElement("div");
    host.current?.replaceChildren(target);
    let cancelled = false;
    let dispose: (() => void) | undefined;

    async function show() {
      if (type === "doc") {
        const { mountMsDoc, parseMsDoc, renderMsDoc } = await import("@file-viewer/doc");
        if (!cancelled) mountMsDoc(target, renderMsDoc(parseMsDoc(data)));
      } else if (type === "pptx") {
        const { PptxViewer } = await import("@file-viewer/pptx");
        if (cancelled) return;
        function fitSlides() {
          const size = viewer.slideDimensions;
          if (size && target.clientWidth) void viewer.setZoom(Math.floor(100 * target.clientWidth / size.width));
        }
        const viewer = await PptxViewer.open(data.slice(0), target, {
          fitMode: "none",
          onSlideSize: fitSlides,
          onError: () => { if (!cancelled) setState("error"); },
          presentationLabels: { exit: "Thoát", previous: "Trang trước", next: "Trang sau", hint: "Nhấn Esc để thoát" },
        });
        const observer = new ResizeObserver(fitSlides);
        observer.observe(target);
        dispose = () => { observer.disconnect(); viewer.destroy(); };
        if (!cancelled) setPresent(() => () => viewer.enterPresentation());
      } else if (type === "ppt") {
        const { loadPptViewer } = await import("@file-viewer/ppt");
        if (cancelled) return;
        const runtime = await loadPptViewer();
        dispose = () => { void runtime.close(); };
        const viewer = await runtime.mount(target, data, { virtualize: true, scrollRoot: host.current });
        dispose = () => { void viewer.close().finally(() => runtime.close()); };
      } else {
        const { Workbook } = await import("exceljs");
        const book = await new Workbook().xlsx.load(data);
        if (!book.worksheets.length) throw new Error();
        if (!cancelled) setWorkbook(book);
      }
    }

    show().then(() => {
      if (cancelled) dispose?.();
      else setState("ready");
    }).catch(() => {
      dispose?.();
      if (!cancelled) setState("error");
    });
    return () => {
      cancelled = true;
      dispose?.();
      target.remove();
    };
  }, [type, data]);

  return (
    <>
      {state === "loading" && <p role="status" className="p-4 text-sm text-ink-soft">Đang đọc tài liệu…</p>}
      {state === "error" && <p role="alert" className="p-4 text-sm text-danger-ink">Không xem được tệp này. Bạn có thể tải bản gốc để mở trên máy.</p>}
      {present && <FullscreenActions><Button tone="secondary" onClick={present}><Presentation className="size-4" aria-hidden /> Trình chiếu</Button></FullscreenActions>}
      <div className="max-h-[78dvh] overflow-auto bg-canvas-muted group-data-[expanded=true]/viewer:max-h-none [&_.pptjs-pages>div]:max-w-full [&_.pptjs-pages>div]:h-auto! [&_.pptjs-pages_canvas]:max-w-full [&_.pptjs-pages_canvas]:h-auto!" ref={host} />
      {workbook && <SheetPreview workbook={workbook} />}
    </>
  );
}

function SheetPreview({ workbook }: { workbook: Workbook }) {
  const [index, setIndex] = useState(0);
  const sheet = workbook.worksheets[index];
  const rows = Math.min(500, sheet.rowCount);
  const columns = Math.min(50, sheet.columnCount);
  return (
    <div className="flex min-h-0 flex-col gap-2 p-3">
      <select className="ss-field" aria-label="Trang tính" value={index} onChange={(event) => setIndex(Number(event.target.value))}>
        {workbook.worksheets.map((item, i) => <option key={item.id} value={i}>{item.name}</option>)}
      </select>
      {(sheet.rowCount > rows || sheet.columnCount > columns) && (
        <p className="text-sm text-ink-muted">Bản xem trước hiển thị tối đa 500 dòng đầu và 50 cột đầu của mỗi trang tính.</p>
      )}
      <div className="max-h-[70dvh] overflow-auto group-data-[expanded=true]/viewer:max-h-none">
        <table className="min-w-full border-collapse text-sm" aria-label={sheet.name}>
          <tbody>
            {Array.from({ length: rows }, (_, i) => (
              <tr key={i}>
                <th scope="row" className="border border-line bg-page p-2 text-ink-muted">{i + 1}</th>
                {Array.from({ length: columns }, (_, j) => {
                  const cell = sheet.getRow(i + 1).findCell(j + 1);
                  return <td key={j} className="max-w-96 whitespace-pre-wrap border border-line p-2">{cell?.text}</td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
