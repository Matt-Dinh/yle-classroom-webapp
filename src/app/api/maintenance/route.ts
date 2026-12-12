import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/api-guard";
import { createLocalDbBackup } from "@/lib/db/connection";
import { cleanupOldSpeakingAudio, updateAppSettings } from "@/lib/db/repository";

export async function POST(req: Request) {
  const guard = await requireStaffApi(["teacher"]);
  if (guard.error) return guard.error;

  const body = (await req.json().catch(() => ({}))) as { action?: string };

  if (body.action === "cleanup_speaking") {
    const cleaned = cleanupOldSpeakingAudio(60);
    return NextResponse.json({ ok: true, cleanedCount: cleaned });
  }

  try {
    const backup = createLocalDbBackup();
    const nowIso = new Date().toISOString();
    updateAppSettings({ lastBackupAt: nowIso });
    return NextResponse.json({ ok: true, backup: { ...backup, createdAt: nowIso } });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Không thể tạo bản sao lưu" },
      { status: 500 }
    );
  }
}
