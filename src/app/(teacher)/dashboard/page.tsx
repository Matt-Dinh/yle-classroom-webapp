import React from "react";
import { getStaffSession } from "@/lib/auth";
import { getDashboardSnapshot } from "@/lib/db/repository";
import { DashboardClient } from "@/components/teacher/dashboard-client";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getStaffSession();
  const isTeacher = session?.role === "teacher";
  // Server-side RBAC redaction: TA never receives revenue, tuition KPIs, or debt alerts in RSC payload
  const snapshot = getDashboardSnapshot({ includeFinancials: isTeacher });

  return <DashboardClient snapshot={snapshot} isTeacher={isTeacher} />;
}
