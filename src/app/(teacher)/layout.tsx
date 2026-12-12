import React from "react";
import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/auth";
import { getAppSettings, listClasses } from "@/lib/db/repository";
import { TeacherShell } from "@/components/teacher-shell";

export const dynamic = "force-dynamic";

export default async function TeacherLayout({ children }: { children: React.ReactNode }) {
  const session = await getStaffSession();
  if (!session) {
    redirect("/login");
  }
  const settings = getAppSettings();
  const firstClass = listClasses({ redactFinancials: true }).find((c) => c.status === "active");

  return (
    <TeacherShell
      session={session}
      schoolName={settings.schoolName}
      firstClassSlug={firstClass?.slug ?? null}
    >
      {children}
    </TeacherShell>
  );
}
