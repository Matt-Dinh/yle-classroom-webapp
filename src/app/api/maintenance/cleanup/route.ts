import crypto from "crypto";
import { NextResponse } from "next/server";
import { requireStaffApi } from "@/lib/api-guard";
import { cleanupOldSpeakingAudio } from "@/lib/db/repository";

function isAuthorizedCron(req: Request): boolean {
  const expected = process.env.CRON_SECRET?.trim();
  if (!expected || expected.length < 16) return false;
  const authHeader = req.headers.get("authorization") ?? "";
  const prefix = "Bearer ";
  if (!authHeader.startsWith(prefix)) return false;
  const token = authHeader.slice(prefix.length);
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  if (!isAuthorizedCron(req)) {
    const guard = await requireStaffApi(["teacher"]);
    if (guard.error) return guard.error;
  }

  const cleanedCount = cleanupOldSpeakingAudio(60);
  return NextResponse.json({ ok: true, cleanedCount });
}
