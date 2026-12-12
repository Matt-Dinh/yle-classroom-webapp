import React from "react";
import { getStaffSession } from "@/lib/auth";
import { listClasses, listStudents } from "@/lib/db/repository";
import { ClassesClient } from "@/components/teacher/classes-client";

export const dynamic = "force-dynamic";

export default async function ClassesPage() {
  const session = await getStaffSession();
  const isTeacher = session?.role === "teacher";
  const classes = listClasses({ redactFinancials: !isTeacher });
  const students = listStudents(undefined, { redactParentToken: !isTeacher });
  const appOrigin = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  return (
    <ClassesClient
      initialClasses={classes}
      initialStudents={students}
      isTeacher={isTeacher}
      appOrigin={appOrigin}
    />
  );
}
