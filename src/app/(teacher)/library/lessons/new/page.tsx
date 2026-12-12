import { LessonEditor } from "@/components/teacher/lesson-editor";
import { listLessonEditorOptions, parseLessonSearchParams, requireLessonTeacher } from "../_data";

export const dynamic = "force-dynamic";

export default async function NewLessonPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireLessonTeacher();
  const parsed = parseLessonSearchParams(await searchParams);

  return <LessonEditor prefill={parsed.success ? parsed.data : {}} {...listLessonEditorOptions()} />;
}
