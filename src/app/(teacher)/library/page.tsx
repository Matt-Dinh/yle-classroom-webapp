import React from "react";
import { getStaffSession } from "@/lib/auth";
import { listUnitsWithAllVocab } from "@/lib/db/repository";
import { LibraryClient } from "@/components/teacher/library-client";

export const dynamic = "force-dynamic";

export default async function LibraryPage() {
  const session = await getStaffSession();
  const units = listUnitsWithAllVocab();

  return <LibraryClient initialUnits={units} isTeacher={session?.role === "teacher"} />;
}
