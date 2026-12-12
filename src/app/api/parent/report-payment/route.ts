import { NextResponse } from "next/server";
import { z } from "zod";
import { markParentReportedTransfer } from "@/lib/db/repository";

const schema = z.object({
  parentToken: z.string().min(6),
  invoiceId: z.string().min(1),
});

export async function POST(req: Request) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu JSON không hợp lệ" }, { status: 400 });
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Yêu cầu không hợp lệ" }, { status: 400 });
  }

  const ok = markParentReportedTransfer(parsed.data.parentToken, parsed.data.invoiceId);
  if (!ok) {
    return NextResponse.json({ error: "Không tìm thấy phiếu học phí tương ứng" }, { status: 404 });
  }
  return NextResponse.json({ ok: true, status: "pending_verify" });
}
