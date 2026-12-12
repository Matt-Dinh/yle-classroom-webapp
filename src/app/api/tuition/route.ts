import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaffApi } from "@/lib/api-guard";
import { getAppSettings, listTuitionInvoices, updateTuitionInvoice } from "@/lib/db/repository";
import { buildTransferNote, renderVietQrDataUrl } from "@/lib/vietqr";

const updateInvoiceSchema = z.object({
  invoiceId: z.string().min(1),
  status: z.enum(["draft", "sent", "pending_verify", "paid"]).optional(),
  adjustmentAmount: z.coerce.number().int().min(-10_000_000).max(10_000_000).optional(),
  adjustmentReason: z.string().max(200).optional(),
});

export async function GET(req: Request) {
  const guard = await requireStaffApi(["teacher"]);
  if (guard.error) return guard.error;

  const period = new URL(req.url).searchParams.get("period") ?? undefined;
  const invoices = listTuitionInvoices({ billingPeriod: period });
  const settings = getAppSettings();

  const enriched = await Promise.all(
    invoices.map(async (inv) => {
      const transferNote = buildTransferNote(inv.studentName, inv.className, inv.billingPeriod);
      const qrDataUrl = await renderVietQrDataUrl({
        bankBin: settings.bankBin,
        accountNo: settings.accountNo,
        amount: inv.finalAmount,
        description: transferNote,
      });
      return { ...inv, transferNote, qrDataUrl };
    })
  );

  return NextResponse.json({ invoices: enriched, bank: settings });
}

export async function PATCH(req: Request) {
  const guard = await requireStaffApi(["teacher"]);
  if (guard.error) return guard.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu JSON không hợp lệ" }, { status: 400 });
  }

  const parsed = updateInvoiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  try {
    const updated = updateTuitionInvoice(parsed.data);
    return NextResponse.json({ invoice: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Không thể cập nhật phiếu học phí" },
      { status: 400 }
    );
  }
}
