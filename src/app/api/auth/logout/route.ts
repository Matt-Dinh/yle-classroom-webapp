import { NextResponse } from "next/server";
import { clearStaffSession, getStaffSession } from "@/lib/auth";

export async function POST() {
  await clearStaffSession();
  return NextResponse.json({ ok: true });
}

export async function GET() {
  const session = await getStaffSession();
  return NextResponse.json({ user: session });
}
