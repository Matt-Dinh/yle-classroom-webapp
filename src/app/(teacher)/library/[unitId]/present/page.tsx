import React from "react";
import { notFound } from "next/navigation";
import { getGlobalTopMissedWords, getUnitWithVocab, listStudents } from "@/lib/db/repository";
import { ClassroomPresenterClient } from "@/components/teacher/classroom-presenter-client";

export const dynamic = "force-dynamic";

export default async function ClassroomPresenterPage({
  params,
}: {
  params: Promise<{ unitId: string }>;
}) {
  const { unitId } = await params;
  const detail = getUnitWithVocab(unitId);
  if (!detail) notFound();

  const levelStudents = listStudents(undefined, { redactParentToken: true }).filter(
    (s) => s.status === "active" && s.yleLevel === detail.unit.yleLevel
  );
  const missedWords = getGlobalTopMissedWords(6).map((w) => w.word);

  return (
    <ClassroomPresenterClient
      unit={detail.unit}
      vocab={detail.vocab}
      students={levelStudents.length > 0 ? levelStudents : listStudents(undefined, { redactParentToken: true }).slice(0, 6)}
      missedWords={missedWords}
    />
  );
}
