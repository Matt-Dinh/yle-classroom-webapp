import { z } from "zod";

export const WORKSHEET_MAX_QUESTIONS = 40;
export const questionTypeSchema = z.enum(["multiple_choice", "fill_blank", "short_answer"]);
export type QuestionType = z.infer<typeof questionTypeSchema>;

const question = z.object({ id: z.string().min(1).max(128), prompt: z.string().trim().min(1).max(1000) });
const answer = z.string().trim().min(1).max(500);

export const worksheetQuestionSchema = z.discriminatedUnion("type", [
  question.extend({
    type: z.literal("multiple_choice"),
    options: z.array(z.string().trim().min(1).max(500)).min(2).max(6),
    correctIndex: z.number().int(),
  }),
  question.extend({ type: z.literal("fill_blank"), answer }),
  question.extend({ type: z.literal("short_answer"), answer }),
]).superRefine((item, context) => {
  if (item.type === "multiple_choice") {
    if (item.correctIndex < 0 || item.correctIndex >= item.options.length) {
      context.addIssue({ code: "custom", path: ["correctIndex"], message: "Hãy chọn đáp án đúng trong các lựa chọn." });
    }
    const unique = new Set(item.options.map((option) => option.normalize().toLowerCase()));
    if (unique.size !== item.options.length) {
      context.addIssue({ code: "custom", path: ["options"], message: "Các lựa chọn phải khác nhau." });
    }
  }
  if (item.type === "fill_blank" && !item.prompt.includes("___")) {
    context.addIssue({ code: "custom", path: ["prompt"], message: "Thêm ___ vào vị trí học sinh cần điền." });
  }
});

export const worksheetSchema = z.object({
  instructions: z.string().trim().max(4000).default(""),
  questions: z.array(worksheetQuestionSchema).max(WORKSHEET_MAX_QUESTIONS).default([]),
}).refine(({ questions }) => new Set(questions.map(({ id }) => id)).size === questions.length, {
  path: ["questions"], message: "Mỗi câu hỏi phải có mã riêng.",
});

export type Worksheet = z.infer<typeof worksheetSchema>;
export type WorksheetQuestion = z.infer<typeof worksheetQuestionSchema>;
export const emptyWorksheet: Worksheet = { instructions: "", questions: [] };
