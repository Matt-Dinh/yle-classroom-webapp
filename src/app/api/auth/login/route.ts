import { NextResponse } from "next/server";
import { z } from "zod";
import { findStaffByEmail } from "@/lib/db/repository";
import {
  checkStaffLoginRateLimit,
  recordStaffLoginFailure,
  resetStaffLoginAttempts,
  setStaffSession,
  verifySecretAsync,
} from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().email("Email không hợp lệ"),
  password: z.string().min(4, "Mật khẩu tối thiểu 4 ký tự").max(128),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Nội dung JSON không hợp lệ." }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  const rate = checkStaffLoginRateLimit(parsed.data.email);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: `Quá nhiều lần đăng nhập sai. Vui lòng thử lại sau ${Math.ceil(rate.retryAfterSec / 60)} phút.` },
      { status: 429 }
    );
  }

  const staff = findStaffByEmail(parsed.data.email);
  if (!staff || !(await verifySecretAsync(parsed.data.password, staff.passwordHash))) {
    recordStaffLoginFailure(parsed.data.email);
    return NextResponse.json({ error: "Sai email hoặc mật khẩu." }, { status: 401 });
  }

  resetStaffLoginAttempts(parsed.data.email);
  await setStaffSession({
    userId: staff.id,
    email: staff.email,
    fullName: staff.fullName,
    role: staff.role,
  });

  return NextResponse.json({
    user: { id: staff.id, email: staff.email, fullName: staff.fullName, role: staff.role },
  });
}
