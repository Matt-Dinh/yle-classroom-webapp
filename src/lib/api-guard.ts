import { NextResponse } from "next/server";
import { getStaffSession, type StaffRole, type StaffSession } from "./auth";

export async function requireStaffApi(
  allowedRoles: StaffRole[] = ["teacher", "ta"]
): Promise<{ session: StaffSession; error?: never } | { session?: never; error: NextResponse }> {
  const session = await getStaffSession();
  if (!session) {
    return {
      error: NextResponse.json(
        { error: "Chưa đăng nhập. Vui lòng đăng nhập tài khoản Giáo viên hoặc Trợ giảng." },
        { status: 401 }
      ),
    };
  }
  if (!allowedRoles.includes(session.role)) {
    return {
      error: NextResponse.json(
      { error: "Tài khoản của bạn không có quyền thực hiện thao tác này." },
        { status: 403 }
      ),
    };
  }
  return { session };
}
