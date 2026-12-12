import { unzipSync } from "fflate";
import { LessonPlanError } from "@/lib/db/lesson-plan-repository";
import { fileIssue, lessonFileType, maxLessonBytes, type LessonFileType } from "@/lib/lesson-files";

const officeParts = {
  docx: "word/document.xml",
  pptx: "ppt/presentation.xml",
  xlsx: "xl/workbook.xml",
};

function matchesType(data: Buffer, type: LessonFileType) {
  const starts = (signature: string) => data.subarray(0, signature.length).toString("latin1") === signature;
  switch (type) {
    case "jpg":
    case "jpeg": return starts("\xff\xd8\xff");
    case "png": return starts("\x89PNG\r\n\x1a\n");
    case "webp": return starts("RIFF") && data.toString("ascii", 8, 12) === "WEBP";
    case "pdf": return starts("%PDF-") && data.subarray(-2048).includes("%%EOF");
    case "txt":
      new TextDecoder("utf-8", { fatal: true }).decode(data);
      return !data.includes(0);
    case "ppt":
    case "doc":
      return starts("\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1") &&
        data.includes(Buffer.from(type === "doc" ? "WordDocument" : "PowerPoint Document", "utf16le"));
    default: {
      if (!starts("PK\x03\x04")) return false;
      let size = 0;
      let count = 0;
      const parts = unzipSync(data, {
        filter(entry) {
          size += entry.originalSize;
          if (++count > 5000 || size > 150 * 1024 * 1024 || /vbaProject\.bin$/i.test(entry.name)) {
            throw new Error("Unsupported Office archive");
          }
          return entry.name === "[Content_Types].xml" || entry.name === officeParts[type];
        },
      });
      return Boolean(parts["[Content_Types].xml"]?.length && parts[officeParts[type]]?.length);
    }
  }
}

export async function readDocument(request: Request, wordOnly = false) {
  const limit = maxLessonBytes + 64 * 1024;
  const tooLarge = new LessonPlanError("Mỗi tệp tối đa 25 MB.", 400);
  if (Number(request.headers.get("content-length")) > limit) throw tooLarge;
  const reader = request.body?.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (reader) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      throw tooLarge;
    }
    chunks.push(value);
  }
  const form = await new Response(Buffer.concat(chunks), {
    headers: { "Content-Type": request.headers.get("content-type") ?? "" },
  }).formData().catch(() => null);
  const file = form?.get("file");
  if (!form || !(file instanceof File)) throw new LessonPlanError("Hãy chọn tệp để tải lên.", 400);
  const issue = fileIssue(file);
  if (issue) throw new LessonPlanError(issue, 400);
  const type = lessonFileType(file.name);
  if (!type || (wordOnly && type !== "docx")) throw new LessonPlanError("Cần tệp Word (.docx).", 400);
  const bytes = Buffer.from(await file.arrayBuffer());
  try {
    if (!matchesType(bytes, type)) throw new Error();
  } catch {
    throw new LessonPlanError("Tệp bị lỗi, quá phức tạp hoặc không đúng định dạng. Hãy thử lưu lại tệp.", 400);
  }
  return { form, filename: file.name.slice(-255), bytes };
}
