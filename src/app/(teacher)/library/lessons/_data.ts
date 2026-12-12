import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/lib/auth";
import { listClasses, listYleUnits } from "@/lib/db/repository";
import { lessonFiltersSchema } from "@/lib/lesson-plans";

export async function requireLessonTeacher() {
  const session = await getStaffSession();
  if (!session) redirect("/login");
  if (session.role !== "teacher") notFound();
}

export function parseLessonSearchParams(params: Record<string, string | string[] | undefined>) {
  return lessonFiltersSchema.safeParse(
    Object.fromEntries(Object.entries(params).filter(([, value]) => value !== ""))
  );
}

export function listLessonClasses() {
  return listClasses({ redactFinancials: true }).map(({ id, name }) => ({ id, name }));
}

export function listLessonEditorOptions() {
  return {
    classes: listLessonClasses(),
    units: listYleUnits().map(({ id, title, yleLevel }) => ({ id, title, yleLevel })),
  };
}
