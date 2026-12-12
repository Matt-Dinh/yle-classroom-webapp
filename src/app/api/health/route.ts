import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/connection";

export async function GET() {
  try {
    const db = getDb();
    const row = db.prepare("SELECT COUNT(*) as classes FROM classes").get() as { classes: number };
    return NextResponse.json({
      status: "ok",
      database: "sqlite",
      activeClasses: row.classes,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { status: "error", message: err instanceof Error ? err.message : "Database error" },
      { status: 500 }
    );
  }
}
