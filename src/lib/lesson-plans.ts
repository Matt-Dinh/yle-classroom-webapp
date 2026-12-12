import { z } from "zod";
import { worksheetSchema, type Worksheet } from "./worksheet";

const programSchema = z.enum(["cambridge_yle", "global_success"]);
const levelSchema = z.enum(["starters", "movers", "flyers"]);
const gradeSchema = z.number().int().min(1).max(5);
const idSchema = z.string().trim().min(1).max(128);
const plannedDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày dạy không hợp lệ").refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value && !value.startsWith("0000-");
}, "Ngày dạy không hợp lệ");

const common = z.object({
  title: z.string().trim().min(1, "Hãy nhập tên giáo án").max(200),
  topic: z.string().trim().min(1, "Hãy nhập chủ đề").max(200),
  objectives: z.string().max(40000).default(""),
  outline: z.string().max(40000).default(""),
  activities: z.string().max(40000).default(""),
  notes: z.string().max(40000).default(""),
  durationMinutes: z.number().int().min(1).max(1440).nullable().default(null),
  classId: idSchema.nullable().default(null),
  plannedDate: plannedDateSchema.nullable().default(null),
  worksheet: worksheetSchema.optional(),
});

export const lessonInputSchema = z.discriminatedUnion("program", [
  common.extend({ program: z.literal("cambridge_yle"), yleLevel: levelSchema, unitId: idSchema.nullable().default(null) }),
  common.extend({ program: z.literal("global_success"), grade: gradeSchema, unitLabel: z.string().trim().min(1, "Hãy nhập Unit hoặc tên bài").max(200) }),
]);

export const lessonRevisionSchema = z.number().int().positive().safe();

export const lessonFiltersSchema = z.object({
  q: z.string().trim().max(200).optional(),
  program: programSchema.optional(),
  yleLevel: levelSchema.optional(),
  grade: z.coerce.number().pipe(gradeSchema).optional(),
  classId: idSchema.optional(),
  plannedDate: plannedDateSchema.optional(),
});

export type LessonInput = z.infer<typeof lessonInputSchema>;
export type LessonFilters = z.infer<typeof lessonFiltersSchema>;
export type LessonPlan = LessonInput & {
  id: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
  worksheet: Worksheet;
  documentName: string | null;
};
