import { NextResponse } from "next/server";
import { z } from "zod";
import { getStudentSession } from "@/lib/auth";
import { requireStaffApi } from "@/lib/api-guard";
import {
  createSpeakingSubmission,
  gradeSpeakingSubmission,
  listSpeakingSubmissions,
} from "@/lib/db/repository";

const AUDIO_DATA_URL_RE = /^data:audio\/(webm|mp4|mpeg|ogg|wav)(;codecs=[a-zA-Z0-9._-]+)?;base64,[A-Za-z0-9+/=]+$/;

const submitSpeakingSchema = z.object({
  unitId: z.string().min(1).max(64),
  promptText: z.string().min(3).max(400),
  audioDataUrl: z
    .string()
    .max(1_500_000)
    .refine((v) => AUDIO_DATA_URL_RE.test(v), "Định dạng âm thanh không hợp lệ")
    .nullable()
    .default(null),
  durationSeconds: z.coerce.number().int().min(1).max(30),
});

const gradeSpeakingSchema = z.object({
  submissionId: z.string().min(1),
  stars: z.coerce.number().int().min(1).max(5),
  feedback: z.string().max(300).default(""),
});

export async function GET() {
  const guard = await requireStaffApi(["teacher", "ta"]);
  if (guard.error) return guard.error;
  return NextResponse.json({ submissions: listSpeakingSubmissions() });
}

export async function POST(req: Request) {
  const session = await getStudentSession();
  if (!session) {
    return NextResponse.json({ error: "Chưa đăng nhập Cổng Học sinh" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  const parsed = submitSpeakingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Bài ghi âm không hợp lệ (tối đa 30 giây)" },
      { status: 400 }
    );
  }

  try {
    const submission = createSpeakingSubmission({
      studentId: session.studentId,
      ...parsed.data,
    });
    return NextResponse.json({ submission }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Không thể lưu bài ghi âm." }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  const guard = await requireStaffApi(["teacher", "ta"]);
  if (guard.error) return guard.error;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Dữ liệu JSON không hợp lệ" }, { status: 400 });
  }

  const parsed = gradeSpeakingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Điểm chấm Speaking không hợp lệ" }, { status: 400 });
  }

  try {
    gradeSpeakingSubmission(parsed.data.submissionId, parsed.data.stars, parsed.data.feedback);
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Không thể chấm bài Speaking" },
      { status: 400 }
    );
  }
}
