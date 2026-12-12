"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Sparkles, Trash2 } from "lucide-react";
import type { LessonInput } from "@/lib/lesson-plans";
import { WORKSHEET_MAX_QUESTIONS, type QuestionType, type Worksheet, type WorksheetQuestion } from "@/lib/worksheet";

const field = "w-full rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-sm text-[#101828]";
const button = "inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white px-3 py-2 text-sm font-semibold text-[#344054] hover:bg-[#F9FAFB] disabled:opacity-50";
const questionTypes: Record<QuestionType, string> = {
  multiple_choice: "Chọn đáp án",
  fill_blank: "Điền từ",
  short_answer: "Trả lời ngắn",
};

function makeQuestion(type: QuestionType): WorksheetQuestion {
  const id = crypto.getRandomValues(new Uint32Array(4)).join("-");
  if (type === "multiple_choice") return { id, type, prompt: "", options: ["", ""], correctIndex: -1 };
  if (type === "fill_blank") return { id, type, prompt: "", answer: "" };
  return { id, type, prompt: "", answer: "" };
}

function answerText(question: WorksheetQuestion) {
  return question.type === "multiple_choice" ? question.options[question.correctIndex] : question.answer;
}

export function WorksheetEditor({ value, onChange, lesson }: {
  value: Worksheet;
  onChange: (update: (previous: Worksheet) => Worksheet) => void;
  lesson: LessonInput;
}) {
  const [type, setType] = useState<QuestionType>("multiple_choice");
  const [count, setCount] = useState(3);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [suggestions, setSuggestions] = useState<WorksheetQuestion[]>([]);
  const full = value.questions.length >= WORKSHEET_MAX_QUESTIONS;
  const tooManySuggestions = suggestions.length + count > WORKSHEET_MAX_QUESTIONS;

  function append(question: WorksheetQuestion) {
    onChange((previous) => previous.questions.length >= WORKSHEET_MAX_QUESTIONS ? previous : {
      ...previous, questions: [...previous.questions, question],
    });
  }

  function move(index: number, direction: -1 | 1) {
    onChange((previous) => {
      const questions = [...previous.questions];
      const target = index + direction;
      if (target < 0 || target >= questions.length) return previous;
      [questions[index], questions[target]] = [questions[target], questions[index]];
      return { ...previous, questions };
    });
  }

  async function generate() {
    if (generating || tooManySuggestions) return;
    setGenerating(true);
    setError("");
    try {
      const response = await fetch("/api/lesson-plans/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lesson, type, count }),
      });
      const result = await response.json() as { questions?: WorksheetQuestion[]; error?: string };
      if (!response.ok || !result.questions) {
        setError(result.error || "Không thể tạo gợi ý. Bạn vẫn có thể soạn câu hỏi thủ công.");
        return;
      }
      const questions = result.questions;
      setSuggestions((previous) => [...previous, ...questions]);
    } catch {
      setError("Kết nối bị gián đoạn. Bạn vẫn có thể soạn câu hỏi thủ công.");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <section aria-labelledby="worksheet-editor-title" className="space-y-4 rounded-xl border border-[#EAECF0] bg-white p-4 shadow-u-xs sm:p-5">
      <div>
        <h2 id="worksheet-editor-title" className="text-base font-bold text-[#101828]">Phiếu bài tập</h2>
        <p className="mt-1 text-sm text-[#475467]">Soạn câu hỏi và đáp án để xem trước và in sau khi lưu giáo án.</p>
      </div>
      <label className="block space-y-1 text-sm font-medium text-[#344054]">
        <span>Hướng dẫn làm bài</span>
        <textarea className={field} value={value.instructions} rows={2} maxLength={4000} onChange={(event) => {
          const instructions = event.currentTarget.value;
          onChange((previous) => ({ ...previous, instructions }));
        }} />
      </label>
      <div className="flex flex-wrap items-end gap-3">
        <label className="block space-y-1 text-sm font-medium text-[#344054]">
          <span>Dạng câu hỏi</span>
          <select className={field} value={type} onChange={(event) => setType(event.currentTarget.value as QuestionType)}>
            {Object.entries(questionTypes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <button type="button" className={button} disabled={full} onClick={() => append(makeQuestion(type))}>
          <Plus size={16} aria-hidden="true" /> Thêm câu hỏi
        </button>
        <label className="block max-w-36 space-y-1 text-sm font-medium text-[#344054]">
          <span>Số gợi ý AI</span>
          <select className={field} value={count} onChange={(event) => setCount(Number(event.currentTarget.value))}>
            {Array.from({ length: 8 }, (_, index) => index + 1).map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <button type="button" className={button} disabled={generating || full || tooManySuggestions} onClick={generate}>
          <Sparkles size={16} aria-hidden="true" /> {generating ? "Đang tạo gợi ý…" : "Tạo gợi ý bằng AI"}
        </button>
      </div>
      {full && <p role="status" className="text-sm text-[#475467]">Phiếu đã đủ {WORKSHEET_MAX_QUESTIONS} câu. Xóa một câu để thêm câu mới.</p>}
      {tooManySuggestions && <p className="text-sm text-[#475467]">Duyệt bớt gợi ý trước khi tạo thêm.</p>}
      {error && <p role="alert" className="rounded-lg bg-[#FEF3F2] p-3 text-sm text-[#B42318]">{error}</p>}
      {suggestions.length > 0 && (
        <div className="space-y-2 rounded-lg border border-[#C7D2FE] bg-[#EEF2FF] p-3">
          <h3 className="text-sm font-semibold text-[#3730A3]">Gợi ý để bạn duyệt</h3>
          <ul className="space-y-2">
            {suggestions.map((question) => (
              <li key={question.id} className="flex flex-wrap items-start justify-between gap-2 rounded-md bg-white p-3 text-sm text-[#344054]">
                <div className="min-w-0 flex-1 space-y-1 break-words">
                  <p>{question.prompt}</p>
                  {question.type === "multiple_choice" && <p>{question.options.join(" · ")}</p>}
                  <p className="font-semibold">Đáp án · {answerText(question)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={button} disabled={full} onClick={() => {
                    append(question);
                    setSuggestions((previous) => previous.filter(({ id }) => id !== question.id));
                  }}>Dùng câu này</button>
                  <button type="button" className={button} onClick={() => setSuggestions((previous) => previous.filter(({ id }) => id !== question.id))}>Bỏ qua</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {value.questions.map((question, index) => (
        <QuestionFields key={question.id} question={question} index={index} last={index === value.questions.length - 1}
          onMove={(direction) => move(index, direction)}
          onRemove={() => onChange((previous) => ({ ...previous, questions: previous.questions.filter(({ id }) => id !== question.id) }))}
          onChange={(updated) => onChange((previous) => ({ ...previous, questions: previous.questions.map((item) => item.id === updated.id ? updated : item) }))} />
      ))}
    </section>
  );
}

function QuestionFields({ question, index, last, onMove, onRemove, onChange }: {
  question: WorksheetQuestion;
  index: number;
  last: boolean;
  onMove: (direction: -1 | 1) => void;
  onRemove: () => void;
  onChange: (question: WorksheetQuestion) => void;
}) {
  const number = index + 1;
  return (
    <fieldset className="space-y-3 rounded-lg border border-[#EAECF0] p-3">
      <legend className="px-1 text-sm font-semibold text-[#344054]">Câu {number} · {questionTypes[question.type]}</legend>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} disabled={!index} aria-label={`Chuyển câu ${number} lên`} onClick={() => onMove(-1)}><ArrowUp size={15} aria-hidden="true" /></button>
        <button type="button" className={button} disabled={last} aria-label={`Chuyển câu ${number} xuống`} onClick={() => onMove(1)}><ArrowDown size={15} aria-hidden="true" /></button>
        <button type="button" className={button} aria-label={`Xóa câu ${number}`} onClick={onRemove}><Trash2 size={15} aria-hidden="true" /></button>
      </div>
      <label className="block space-y-1 text-sm font-medium text-[#344054]">
        <span>Đề bài</span>
        <textarea className={field} value={question.prompt} rows={2} maxLength={1000} required placeholder={question.type === "fill_blank" ? "VD: She ___ breakfast at seven." : undefined} onChange={(event) => onChange({ ...question, prompt: event.currentTarget.value })} />
      </label>
      {question.type === "multiple_choice" ? (
        <MultipleChoiceFields question={question} onChange={onChange} />
      ) : (
        <label className="block space-y-1 text-sm font-medium text-[#344054]">
          <span>{question.type === "short_answer" ? "Đáp án mẫu" : "Đáp án"}</span>
          <textarea className={field} value={question.answer} maxLength={500} rows={2} required onChange={(event) => onChange({ ...question, answer: event.currentTarget.value })} />
        </label>
      )}
    </fieldset>
  );
}

function MultipleChoiceFields({ question, onChange }: {
  question: Extract<WorksheetQuestion, { type: "multiple_choice" }>;
  onChange: (question: WorksheetQuestion) => void;
}) {
  function remove(index: number) {
    const options = question.options.filter((_, optionIndex) => index !== optionIndex);
    const previous = question.correctIndex;
    const correctIndex = index === previous ? -1 : index < previous ? previous - 1 : previous;
    onChange({ ...question, options, correctIndex });
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-[#344054]">Chọn một đáp án đúng.</p>
      {question.options.map((option, index) => {
        const letter = String.fromCharCode(65 + index);
        return (
          <div key={index} className="flex items-center gap-2">
            <input type="radio" name={`correct-${question.id}`} aria-label={`Đánh dấu ${letter} là đáp án đúng`} checked={question.correctIndex === index} onChange={() => onChange({ ...question, correctIndex: index })} />
            <input className={field} aria-label={`Lựa chọn ${letter}`} value={option} required maxLength={500} onChange={(event) => {
              const options = [...question.options];
              options[index] = event.currentTarget.value;
              onChange({ ...question, options });
            }} />
            <button type="button" className={button} disabled={question.options.length <= 2} aria-label={`Xóa lựa chọn ${letter}`} onClick={() => remove(index)}><Trash2 size={15} aria-hidden="true" /></button>
          </div>
        );
      })}
      <button type="button" className={button} disabled={question.options.length >= 6} onClick={() => onChange({ ...question, options: [...question.options, ""] })}>
        <Plus size={16} aria-hidden="true" /> Thêm lựa chọn
      </button>
    </div>
  );
}
