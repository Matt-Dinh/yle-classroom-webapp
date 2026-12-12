"use client";

import { Printer } from "lucide-react";

export function WorksheetPrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-[#4F46E5] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4338CA]">
      <Printer className="size-4" aria-hidden="true" /> In / Lưu PDF
    </button>
  );
}
