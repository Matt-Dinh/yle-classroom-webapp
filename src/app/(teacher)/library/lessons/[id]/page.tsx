import { notFound } from "next/navigation";
import { LessonEditor } from "@/components/teacher/lesson-editor";
import { getLessonPlan } from "@/lib/db/lesson-plan-repository";
import { listLessonEditorOptions, requireLessonTeacher } from "../_data";

export const dynamic = "force-dynamic";

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  await requireLessonTeacher();
  const { id } = await params;
  const lesson = getLessonPlan(id);
  if (!lesson) notFound();

  return <LessonEditor key={lesson.id} lesson={lesson} {...listLessonEditorOptions()} />;
}
