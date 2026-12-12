# Hướng dẫn khởi chạy — Sunny Shield YLE

Tài liệu này hướng dẫn cài đặt, chạy thử trên máy cá nhân, kiểm thử và cấu hình triển khai cho Web App Quản lý & Dạy học Tiếng Anh Cambridge YLE (**Sunny Shield YLE**).

## 1. Yêu cầu hệ thống

- **Node.js `>= 24.0.0`** (dùng module `node:sqlite` tích hợp sẵn, không cần biên dịch native addon trên Windows/macOS/Linux).
- **npm `>= 10`**.

## 2. Cài đặt và chạy local (Zero-Config)

1. Sao chép file biến môi trường mẫu và sinh khóa phiên `SESSION_SECRET` (tối thiểu 32 ký tự):

   ```powershell
   Copy-Item .env.example .env.local
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

   Dán chuỗi vừa sinh vào dòng `SESSION_SECRET=` trong `.env.local`.

2. Cài đặt dependencies (nếu chưa cài):

   ```powershell
   npm install
   ```

3. Chạy máy chủ phát triển:

   ```powershell
   npm run dev
   ```

   Mở trình duyệt tại `http://localhost:3000`. Ở lần khởi chạy đầu tiên, ứng dụng tự động khởi tạo cơ sở dữ liệu SQLite tại `data/yle-classroom.db` kèm dữ liệu mẫu đầy đủ cho 3 cấp độ **Pre A1 Starters**, **A1 Movers** và **A2 Flyers**.

## 3. Tài khoản dùng thử (Seed Local)

| Vai trò | Đường dẫn | Thông tin đăng nhập | Phạm vi quyền |
| --- | --- | --- | --- |
| **Giáo viên chủ nhiệm** | `/login` | `lan.teacher@yle.vn` / `Teacher@123` | Toàn quyền 4 trụ cột: Điểm danh, Lớp/HS, Học phí & VietQR, Kho YLE, Thi thử 15 Khiên, Dashboard 8 KPI, Xuất Excel & Sao lưu |
| **Trợ giảng (TA)** | `/login` | `minh.ta@yle.vn` / `Assistant@123` | Điểm danh, nhận xét nhanh, Kho học liệu & chấm thi thử; bị chặn hoàn toàn (`403`) khỏi Học phí, Cài đặt, Xuất Excel và bị ẩn `feePerSession`, doanh thu, `parentToken` |
| **Học sinh (6–11 tuổi)** | `/play/starters-01` | Chọn Avatar + PIN `1234` | 4 mini-game tự chấm (`Flashcard`, `Nghe-Chọn`, `Ghép chữ`, `Đọc hiểu`) + Ghi âm Speaking 15–30s |
| **Phụ huynh (Zero-Login)** | `/p/ph-minhanh-st01-demo` | Không cần mật khẩu | Xem nhật ký buổi học, lịch sử 15 Khiên, tải ảnh VietQR PNG và bấm báo đã chuyển khoản |

> **Lưu ý bảo mật:** Nút điền nhanh tài khoản mẫu trên trang `/login` chỉ hiển thị khi chạy local (`NODE_ENV !== "production"`) hoặc khi bật tường minh `NEXT_PUBLIC_DEMO_MODE=true`. Trong môi trường production, luôn đổi mật khẩu mặc định và thiết lập `SESSION_SECRET` tối thiểu 32 ký tự.

## 4. Lệnh kiểm thử và build

```powershell
npm run typecheck   # Kiểm tra kiểu TypeScript (tsc --noEmit)
npm run lint        # Kiểm tra ESLint
npm test            # Chạy 20 test unit & integration với SQLite in-memory (Vitest)
npm run build       # Biên dịch bản production Next.js 15
npm start           # Chạy bản production vừa build
```

## 5. Chuyển lên Supabase PostgreSQL và sao lưu tự động

- **Schema & RLS PostgreSQL:** Áp dụng file [0001_initial_schema.sql](../supabase/migrations/0001_initial_schema.sql) vào dự án Supabase; file đã bao gồm đủ 12 bảng, 7 secondary index, ràng buộc duy nhất cho lịch buổi học và đầy đủ chính sách RLS tách quyền `teacher` / `ta`.
- **Sao lưu mã hóa AES-256 & dọn dẹp audio 60 ngày:** Workflow [daily-backup.yml](../.github/workflows/daily-backup.yml) chạy hằng ngày lúc 02:00 giờ Việt Nam khi bạn bật Repository Variable `ENABLE_AUTOMATED_BACKUPS=true` và cấu hình 4 GitHub Secrets:
  - `SUPABASE_DB_URL`
  - `BACKUP_ENCRYPTION_KEY` (khóa mã hóa AES-256-CBC PBKDF2 trước khi tải artifact)
  - `APP_URL`
  - `CRON_SECRET` (khớp với biến môi trường `CRON_SECRET` trên ứng dụng để gọi `POST /api/maintenance/cleanup`)

## 6. Tài liệu liên quan

- [Danh mục tính năng (4 Trụ cột & Vòng lặp B1–B6)](./function-list.md)
- [Kiến trúc & Công nghệ](./tech-stack.md)
- [Hệ thống Thiết kế Duolingo × Untitled UI](./design-guidelines.md)
