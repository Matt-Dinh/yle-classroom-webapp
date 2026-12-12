# Báo cáo Code Review, UX/AX & Xác minh — Sunny Shield YLE

- **Ngày thực hiện:** 2026-12-03 (Asia/Saigon)
- **Phạm vi:** Toàn bộ mã nguồn Web App Cambridge YLE (`src/`, `public/`, `supabase/`, `.github/workflows/`)
- **Kết quả tổng thể:** **PASS** — Toàn bộ 8 phát hiện mức Blocking ban đầu và 1 phát hiện Blocking bổ sung ở lượt re-review đã được xử lý triệt để; toàn bộ bài kiểm thử tự động, bản build production, 45 live E2E probe và quét AX discovery surfaces đều đạt 0 lỗi.

## 1. Tổng hợp Code Review (2 vòng rà soát độc lập bởi `code-reviewer`)

### Vòng 1 → Vá lỗi
1. **Cách ly phiên xác thực theo vai trò (`src/lib/auth.ts`):** Bổ sung trường `kind: "staff" | "student"` và khóa HMAC dẫn xuất riêng theo domain (`yle-domain:staff`, `yle-domain:student`) để loại trừ hoàn toàn lỗi dùng nhầm cookie học sinh cho trang giáo viên.
2. **Bảo mật khóa phiên & chống brute-force (`src/lib/auth.ts`, `src/app/api/auth/login/route.ts`, `src/app/login/page.tsx`):** Bỏ chuỗi fallback cứng; yêu cầu bắt buộc `SESSION_SECRET >= 32` ký tự trên `VERCEL=1` và dùng khóa ngẫu nhiên theo tiến trình khi chạy local; chuyển xác thực sang `scrypt` bất đồng bộ kèm bộ giới hạn tốc độ có trần bộ nhớ cho cả Staff (6 lần/10 phút) và Student PIN (5 lần/10 phút); ẩn nút điền nhanh tài khoản mẫu trên production.
3. **Bảo vệ quyền riêng tư trẻ em (`src/app/page.tsx`):** Gỡ bỏ `listStudents()` và mọi đường dẫn `/p/[parentToken]` khỏi trang chủ công khai.
4. **Chặn rò rỉ dữ liệu với vai trò Trợ giảng (`ta`):** Ẩn phía máy chủ toàn bộ `feePerSession`, doanh thu, KPI học phí, cảnh báo nợ phí và `parentToken` trên API (`/api/classes`, `/api/students`, `/api/attendance`) và tất cả các trang RSC dành cho Trợ giảng.
5. **Toàn vẹn sổ học phí & buổi học (`src/lib/db/repository.ts`, `src/lib/billing.ts`):** Khóa phiếu học phí ở trạng thái `sent`, `pending_verify`, `paid` trước việc tự động tính lại khi lưu điểm danh; chặn chỉnh sửa số tiền hoặc đảo ngược trạng thái phiếu `paid`; xác thực học sinh thuộc đúng lớp trước khi lưu điểm danh; xử lý đúng buổi học bù (`makeup`) và số buổi còn lại gói (`session_pack`).
6. **An toàn SQLite WAL & sao lưu (`src/lib/db/connection.ts`):** Bổ sung `PRAGMA busy_timeout = 5000`, ràng buộc duy nhất `UNIQUE(class_id, session_date, session_type)` kèm `CREATE UNIQUE INDEX IF NOT EXISTS`, 7 index phụ và thay thế `fs.copyFileSync` bằng lệnh snapshot chuẩn `VACUUM INTO`.
7. **Chất lượng học tập Kid Portal & Presenter (`src/components/illustrations.tsx`, `src/components/student/kid-portal-client.tsx`, `src/components/teacher/classroom-presenter-client.tsx`):** Mở rộng minh họa vector riêng biệt cho từng từ vựng, chuẩn hóa ngữ pháp tiếng Anh câu Read & Match, đồng bộ bài tập ngay sau khi đăng nhập PIN, khóa double-tap tránh điểm vượt 100%, sửa theo dõi phím trùng trong Word Builder, bổ sung fallback ghi âm `audio/mp4` cho Safari và dọn dẹp micro/interval khi chuyển màn hình hoặc thoát.
8. **Chuyển đổi VietQR sang PNG & Hạ tầng sản xuất (`src/lib/vietqr.ts`, `supabase/migrations/0001_initial_schema.sql`, `.github/workflows/daily-backup.yml`, `src/app/api/maintenance/cleanup/route.ts`):** Sinh mã VietQR dạng PNG Data URL (`<img>` + nút tải ảnh cho Zalo) loại bỏ `dangerouslySetInnerHTML`; hoàn thiện chính sách RLS trên đủ 12 bảng PostgreSQL; thêm mã hóa AES-256 kèm `set -euo pipefail` trong workflow sao lưu và endpoint dọn audio xác thực bằng `CRON_SECRET`.

### Vòng 2 (Re-Review) → Vá triệt để lỗi phát hiện thêm
- **Blocking duy nhất còn sót:** `src/app/(teacher)/exams/page.tsx` gọi `listStudents()` chưa kèm `{ redactParentToken: true }`. Đã vá ngay và bổ sung kiểm tra tự động trong E2E probe cho cả 7 trang Trợ giảng có thể truy cập (`/today`, `/classes`, `/classes/students/stu-01`, `/library`, `/library/unit-st-04/present`, `/exams`, `/dashboard`).
- **4 điểm Medium bổ sung:** Bọc `try/catch` trả mã `400` cho `POST /api/exams` và `POST /api/library` khi thiếu `studentId`/`unitId`; thêm `set -euo pipefail` vào `daily-backup.yml`; thêm `CREATE UNIQUE INDEX IF NOT EXISTS idx_sessions_unique_slot` và hậu tố ngẫu nhiên tên file backup; gọi `stopRecording()` khi bé quay lại hub hoặc đăng xuất; khóa giao diện điều chỉnh số tiền trên phiếu học phí `paid` và chặn JSON literal `null` ở `/api/students`.

## 2. Kết quả kiểm tra AX & Discoverability (`ak-enhance-ux-ax --auto`)

- Bổ sung động OpenGraph PNG `1200×630` tại `src/app/opengraph-image.tsx`.
- Thiết lập `metadataBase`, `canonical` và `openGraph.url` trong `src/app/layout.tsx`.
- Bổ sung dòng `Sitemap:` và chặn lập chỉ mục `/library`, `/exams` trong `src/app/robots.ts`.
- Chuẩn hóa liên kết Markdown trong `public/llms.txt`.
- Kết quả chạy lại `check-discovery-surfaces.mjs`: **`DISCOVERY_EXIT_CODE: 0` (0 ERROR)**; chỉ còn 5 `WARN` tùy chọn cho trang tài liệu tĩnh (`llms-full.txt`, bản `.md` cho từng trang và JSON-LD trên `/login`), phù hợp với ứng dụng quản trị cần đăng nhập.

## 3. Bằng chứng xác minh cuối cùng

| Hạng mục kiểm tra | Lệnh / Công cụ | Kết quả |
| --- | --- | --- |
| Kiểm tra kiểu tĩnh | `npm run typecheck` | PASS — 0 lỗi |
| Kiểm tra chuẩn mã nguồn | `npm run lint` | PASS — 0 cảnh báo, 0 lỗi |
| Unit & Integration Test | `npm test` (Vitest + SQLite `:memory:`) | PASS — 20/20 bài test qua |
| Build Production | `npm run build` (Next.js 15.5.29) | PASS — 34 route biên dịch sạch |
| Live E2E HTTP & Security | `scratch/e2e_probe.mjs` trên `next start` | PASS — 45/45 assertion (gồm 7/7 trang TA không rò `parentToken`, VietQR PNG, Excel 12.495 bytes, CRON auth, JSON malformed `400`) |
| Quét AX Discovery | `check-discovery-surfaces.mjs` | PASS — 0 lỗi (`exit code 0`) |

## 4. Các điểm mở / lưu ý khi triển khai thực tế

- Nếu triển khai ứng dụng trên môi trường Node/Docker tự quản (không phải Vercel), cần thiết lập cố định biến môi trường `SESSION_SECRET` tối thiểu 32 ký tự để không làm mất phiên đăng nhập khi tiến trình khởi động lại.
- Ứng dụng hiện đã được kiểm thử đầy đủ tại local; chưa thực hiện `git commit`, `git push` hay deploy lên máy chủ cloud theo đúng ranh giới ủy quyền.
