export const lessonFileTypes = {
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  doc: "application/msword",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ppt: "application/vnd.ms-powerpoint",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  txt: "text/plain; charset=utf-8",
} as const;

export type LessonFileType = keyof typeof lessonFileTypes;
export const maxLessonBytes = 25 * 1024 * 1024;
export const acceptedLessonFiles = Object.keys(lessonFileTypes).map((type) => "." + type).join(",");

export function lessonFileType(name: string): LessonFileType | null {
  const extension = name.split(".").pop()?.toLowerCase();
  return name.includes(".") && extension && Object.hasOwn(lessonFileTypes, extension)
    ? extension as LessonFileType : null;
}

export function fileIssue(file: File) {
  if (!lessonFileType(file.name)) return "Định dạng tệp chưa được hỗ trợ.";
  if (!file.size) return "Tệp trống.";
  if (file.size > maxLessonBytes) return "Mỗi tệp tối đa 25 MB.";
  return null;
}
