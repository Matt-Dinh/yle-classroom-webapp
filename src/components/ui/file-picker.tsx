"use client";

import { useId, useState } from "react";
import { UploadCloud } from "lucide-react";
import { cn } from "@/lib/utils";

export function FilePicker({ accept, hint, onSelect, disabled, selectedCount }: {
  accept: string;
  hint: string;
  onSelect?: (files: File[]) => void;
  disabled?: boolean;
  selectedCount?: number;
}) {
  const id = useId();
  const [dragging, setDragging] = useState(false);
  const [localCount, setCount] = useState(0);
  const count = selectedCount ?? localCount;

  function choose(files: FileList | null) {
    if (disabled || !files?.length) return;
    setCount(files.length);
    onSelect?.(Array.from(files));
  }

  return (
    <label
      className={cn("relative grid cursor-pointer justify-items-center gap-1 rounded-control border-2 border-dashed p-5 text-center text-sm focus-within:outline-2 focus-within:outline-focus",
        dragging ? "border-brand bg-brand-soft" : "border-line-strong bg-page hover:border-brand",
        disabled && "cursor-wait opacity-60")}
      onDragOver={(event) => { event.preventDefault(); if (!disabled) setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => { event.preventDefault(); setDragging(false); choose(event.dataTransfer.files); }}
    >
      <input type="file" multiple accept={accept} disabled={disabled} className="sr-only"
        aria-label="Chọn tệp" aria-describedby={id}
        onChange={(event) => { choose(event.target.files); event.target.value = ""; }} />
      <UploadCloud className="size-7 text-brand" aria-hidden />
      <span className="font-bold text-brand-hover">{count ? `Đã chọn ${count} tệp · Chọn lại` : "Chọn tệp hoặc kéo thả vào đây"}</span>
      <span id={id} className="text-ink-muted">{hint}</span>
    </label>
  );
}
