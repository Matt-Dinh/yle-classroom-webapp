import React from "react";
import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/auth";
import { getAppSettings, listTuitionInvoices } from "@/lib/db/repository";
import { buildTransferNote, renderVietQrDataUrl } from "@/lib/vietqr";
import { TuitionClient } from "@/components/teacher/tuition-client";

export const dynamic = "force-dynamic";

export default async function TuitionPage() {
  const session = await getStaffSession();
  if (!session || session.role !== "teacher") {
    redirect("/today");
  }

  const invoices = listTuitionInvoices();
  const settings = getAppSettings();
  const appOrigin = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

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

  return <TuitionClient initialInvoices={enriched} bank={settings} appOrigin={appOrigin} />;
}
