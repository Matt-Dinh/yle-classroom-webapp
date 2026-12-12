import React from "react";
import { redirect } from "next/navigation";
import { getStaffSession } from "@/lib/auth";
import { getAppSettings } from "@/lib/db/repository";
import { SettingsClient } from "@/components/teacher/settings-client";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const session = await getStaffSession();
  if (!session || session.role !== "teacher") {
    redirect("/today");
  }

  const settings = getAppSettings();
  return <SettingsClient initialSettings={settings} />;
}
