import React from "react";
import { listMockExams, listSpeakingSubmissions, listStudents } from "@/lib/db/repository";
import { ExamsClient } from "@/components/teacher/exams-client";

export const dynamic = "force-dynamic";

export default function ExamsPage() {
  const exams = listMockExams();
  const speaking = listSpeakingSubmissions();
  const students = listStudents(undefined, { redactParentToken: true }).filter((s) => s.status === "active");

  return <ExamsClient initialExams={exams} initialSpeaking={speaking} students={students} />;
}
