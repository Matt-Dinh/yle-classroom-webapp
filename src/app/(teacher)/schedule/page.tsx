import { getStaffSession } from "@/lib/auth";
import { getDb } from "@/lib/db/connection";
import { readScheduleWeek } from "@/lib/db/schedule-repository";
import { getTodayIso } from "@/lib/utils";
import { weekStart } from "@/lib/schedule";
import { ScheduleClient } from "@/components/teacher/schedule-client";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ week?: string; classId?: string }> }) {
  const session = await getStaffSession();
  if (!session) redirect("/login");
  const params = await searchParams;
  const today = getTodayIso();
  let week = today;
  try { week = weekStart(params.week ?? today); } catch { week = weekStart(today); }
  const initial = readScheduleWeek(getDb(), week, today);
  return <ScheduleClient initial={initial} canEdit={session.role === "teacher"} initialClassId={params.classId} />;
}
