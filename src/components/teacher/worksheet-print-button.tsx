"use client";

import { Printer } from "lucide-react";

export function WorksheetPrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="ss-button ss-button-primary">
      <Printer className="size-4" aria-hidden="true" /> In / Lưu PDF
    </button>
  );
}
