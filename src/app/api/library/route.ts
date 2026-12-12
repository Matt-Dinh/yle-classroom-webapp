import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaffApi } from "@/lib/api-guard";
import { addVocabItems, createYleUnit, getUnitWithVocab, listYleUnits } from "@/lib/db/repository";
import { parseCsvRows } from "@/lib/utils";

const createUnitSchema = z.object({
  action: z.literal("create_unit"),
  yleLevel: z.enum(["starters", "movers", "flyers"]),
  unitNumber: z.coerce.number().int().min(1).max(50),
  title: z.string().min(2),
  topic: z.string().min(2),
  grammarFocus: z.string().min(2),
  objectives: z.string().optional().default(""),
});

const addVocabSchema = z.object({
  action: z.literal("add_vocab"),
  unitId: z.string().min(1),
  word: z.string().min(1),
  ipa: z.string().optional().default(""),
  meaningVi: z.string().min(1),
  exampleSentence: z.string().optional().default(""),
  illustrationKey: z.string().optional(),
});

const importVocabSchema = z.object({
  action: z.literal("import_vocab_csv"),
  unitId: z.string().min(1),
  csvText: z.string().min(3),
});

export async function GET(req: Request) {
  const guard = await requireStaffApi(["teacher", "ta"]);
  if (guard.error) return guard.error;

  const unitId = new URL(req.url).searchParams.get("unitId");
  if (unitId) {
    const detail = getUnitWithVocab(unitId);
    if (!detail) return NextResponse.json({ error: "Không tìm thấy Unit" }, { status: 404 });
    return NextResponse.json(detail);
  }

  return NextResponse.json({ units: listYleUnits() });
}

export async function POST(req: Request) {
  const guard = await requireStaffApi(["teacher"]);
  if (guard.error) return guard.error;

  let body: Record<string, unknown>;
  try {
    const raw = await req.json();
    if (!raw || typeof raw !== "object") {
      return NextResponse.json({ error: "Dữ liệu JSON không hợp lệ" }, { status: 400 });
    }
    body = raw as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Dữ liệu JSON không hợp lệ" }, { status: 400 });
  }

  if (body.action === "create_unit") {
    const parsed = createUnitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dữ liệu Unit không hợp lệ" }, { status: 400 });
    }
    try {
      const unit = createYleUnit(parsed.data);
      return NextResponse.json({ unit }, { status: 201 });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Unit số này đã tồn tại ở cấp độ đã chọn" },
        { status: 400 }
      );
    }
  }

  if (body.action === "add_vocab") {
    const parsed = addVocabSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dữ liệu từ vựng không hợp lệ" }, { status: 400 });
    }
    try {
      const added = addVocabItems(parsed.data.unitId, [parsed.data]);
      return NextResponse.json({ added }, { status: 201 });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Không tìm thấy Unit tương ứng" },
        { status: 400 }
      );
    }
  }

  if (body.action === "import_vocab_csv") {
    const parsed = importVocabSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Nội dung CSV không hợp lệ" }, { status: 400 });
    }
    const rows = parseCsvRows(parsed.data.csvText);
    const items = rows
      .filter((cols, idx) => !(idx === 0 && cols[0]?.toLowerCase() === "word") && cols[0] && cols[2])
      .map((cols) => ({
        word: cols[0],
        ipa: cols[1] || "/.../",
        meaningVi: cols[2],
        exampleSentence: cols[3] || `This is ${cols[0]}.`,
        illustrationKey: cols[4] || cols[0].toLowerCase(),
      }));
    try {
      const added = addVocabItems(parsed.data.unitId, items);
      return NextResponse.json({ added }, { status: 201 });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Không tìm thấy Unit tương ứng" },
        { status: 400 }
      );
    }
  }

  return NextResponse.json({ error: "Hành động không được hỗ trợ" }, { status: 400 });
}
