import React from "react";
import { getStaffSession } from "@/lib/auth";
import { getAppSettings, listTodayOrRecentSessions, listYleUnits } from "@/lib/db/repository";
import { TodayAttendanceClient } from "@/components/teacher/today-attendance-client";

export const dynamic = "force-dynamic";

export default async function TodayPage({ searchParams }: { searchParams: Promise<{ sessionId?: string }> }) {
  const session = await getStaffSession();
  const isTeacher = session?.role === "teacher";
  const sessions = listTodayOrRecentSessions({ redactParentToken: !isTeacher });
  const units = listYleUnits();
  const settings = getAppSettings();
  const appOrigin = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  return (
    <TodayAttendanceClient
      initialSessions={sessions}
      units={units}
      quickTags={settings.quickTags}
      appOrigin={appOrigin}
      canShareParentLink={isTeacher}
      selectedSessionId={(await searchParams).sessionId}
    />
  );
}
