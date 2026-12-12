import React from "react";
import { notFound } from "next/navigation";
import { getStudentSession } from "@/lib/auth";
import {
  getClassBySlug,
  getStudentActiveMission,
  getUnitWithVocab,
  listStudents,
  listYleUnits,
} from "@/lib/db/repository";
import { KidPortalClient } from "@/components/student/kid-portal-client";

export const dynamic = "force-dynamic";

export default async function StudentClassPlayPage({
  params,
}: {
  params: Promise<{ classSlug: string }>;
}) {
  const { classSlug } = await params;
  const cls = getClassBySlug(classSlug);
  if (!cls) notFound();

  const classStudents = listStudents(cls.id).filter((s) => s.status === "active");
  const roster = classStudents.map((s) => ({
    id: s.id,
    shortName: s.fullName.split(" ").slice(-2).join(" "),
    englishName: s.englishName,
    avatarId: s.avatarId,
    totalStars: s.totalStars,
  }));

  const studentSession = await getStudentSession();
  const matchedStudent =
    studentSession && classStudents.some((s) => s.id === studentSession.studentId)
      ? getStudentActiveMission(studentSession.studentId)
      : null;

  const fallbackUnitId = listYleUnits(cls.yleLevel)[0]?.id;
  const unitDetail =
    matchedStudent?.activeUnit ?? (fallbackUnitId ? getUnitWithVocab(fallbackUnitId) : null);

  return (
    <KidPortalClient
      className={cls.name}
      roster={roster}
      initialKid={
        matchedStudent
          ? {
              id: matchedStudent.student.id,
              fullName: matchedStudent.student.fullName,
              englishName: matchedStudent.student.englishName,
              avatarId: matchedStudent.student.avatarId,
              totalStars: matchedStudent.student.totalStars,
              completedMissions: matchedStudent.completedMissions,
            }
          : null
      }
      activeUnit={unitDetail?.unit ?? null}
      vocab={unitDetail?.vocab ?? []}
    />
  );
}
