import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/api-guard";
import { buildFullExcelExport } from "@/lib/excel-export";
import { getTodayIso } from "@/lib/utils";

export async function GET() {
  const guard = await requireStaffApi(["teacher"]);
  if (guard.error) return guard.error;

  const buffer = await buildFullExcelExport();
  const fileName = `YLE-Classroom-Backup-${getTodayIso()}.xlsx`;

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fileName}"`,
      "Cache-Control": "no-store",
    },
  });
}
