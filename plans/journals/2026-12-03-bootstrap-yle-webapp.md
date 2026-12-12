# Technical Journal — Bootstrap Web App Cambridge YLE (Sunny Shield YLE)

- **Ngày:** 2026-12-03 (Asia/Saigon)
- **Quy trình:** `/ak-bootstrap web app` (`--auto`, phạm vi đầy đủ không `--yagni`)
- **Trạng thái xuất bản:** Lưu nội bộ tại `plans/journals/` (môi trường máy không cài `ak` CLI nên không đồng bộ AgentWiki).

## 1. Bối cảnh và quyết định kiến trúc chính

Dự án hiện thực hóa toàn bộ bản kế hoạch hệ thống 4 bảng trong [KeHoach_WebApp_TiengAnh_YLE_4Bang_TuDuyHeThong.xlsx](../../KeHoach_WebApp_TiengAnh_YLE_4Bang_TuDuyHeThong.xlsx) cho trung tâm/lớp tiếng Anh thiếu nhi Cambridge YLE (`Pre A1 Starters`, `A1 Movers`, `A2 Flyers`, 6–11 tuổi).

- **Ngôn ngữ thiết kế:** Chốt phương án **Duolingo × Untitled UI** sau vòng nghiên cứu trực tiếp cùng người dùng (`Plus Jakarta Sans` cho Giáo viên/Phụ huynh, `Baloo 2` có hỗ trợ tiếng Việt bản địa cho Kid Portal/Flashcard thay vì `Fredoka` thiếu bộ dấu tiếng Việt, `JetBrains Mono` cho IPA/số học phí; hoàn toàn không dùng system emoji).
- **Chiến lược cơ sở dữ liệu hai lớp:** Tận dụng module `node:sqlite` (`DatabaseSync`) có sẵn trên Node 24 để chạy ngay lập tức ở local với đầy đủ giao dịch ACID (`data/yle-classroom.db`) mà không cần cài C++ build tools trên Windows, đồng thời bàn giao đầy đủ schema PostgreSQL kèm chính sách RLS 12 bảng trong `supabase/migrations/0001_initial_schema.sql`.
- **VietQR không phụ thuộc API ngoài:** Sinh payload EMVCo VietQR chuẩn kèm CRC16-CCITT ngay trong ứng dụng và kết xuất thành ảnh PNG Data URL (`qrcode`), vừa an toàn (không dùng `dangerouslySetInnerHTML`) vừa cho phép phụ huynh tải ảnh trực tiếp trên Zalo iOS/Android.

## 2. Sự cố kỹ thuật đã gặp và cách xử lý

1. **Google Fonts `Fredoka` thiếu subset tiếng Việt:** Xác minh trực tiếp qua tìm kiếm tài liệu Google Fonts và chuyển sang `Baloo 2` (Ek Type) đảm bảo dấu tiếng Việt tròn trịa, đồng đều nét trên màn hình máy chiếu và tablet của bé.
2. **Hạn chế sandbox trên Windows khi cài gói, build Google Fonts và kiểm thử loopback:** Các bước thuần mã nguồn (`typecheck`, `lint`, `vitest`) chạy hoàn toàn trong sandbox; riêng `npm run build` (tải font Google / lỗi `EPERM mkdir` tạm thời trên Windows) và probe HTTP localhost (`e2e_probe.mjs`, `run_ax_scan.mjs`) chạy có kiểm soát ngoài sandbox để xác minh trên server production thật (`next start`).
3. **Nâng cấp schema SQLite trên file DB đã tồn tại:** Bổ sung `CREATE UNIQUE INDEX IF NOT EXISTS idx_sessions_unique_slot` song song với ràng buộc `UNIQUE` trong `CREATE TABLE IF NOT EXISTS` để cả cơ sở dữ liệu mới lẫn cơ sở dữ liệu nâng cấp đều chống được trùng lịch buổi học khi ghi đồng thời.
4. **Rò rỉ `parentToken` cho vai trò Trợ giảng ở trang `/exams`:** Phát hiện ở vòng re-review thứ 2 của `code-reviewer`; đã chuyển `listStudents()` sang chế độ `{ redactParentToken: true }` và khóa vĩnh viễn bằng 7 assertion kiểm tra HTML trả về cho toàn bộ 7 trang Trợ giảng trong bộ E2E probe.

## 3. Kết quả bàn giao

- Toàn bộ 4 trụ cột nghiệp vụ (TC1–TC4), vòng lặp 6 bước B1→B6, 34 route Next.js 15, 20 bài test Vitest, 45 live E2E HTTP/security probe và bộ quét AX discovery (`0 error`) đã hoàn tất và xác minh sạch tại máy local.
- Hai tệp gốc của người dùng (`KeHoach_WebApp_TiengAnh_YLE_4Bang_TuDuyHeThong.xlsx` và `design-system-preview.html`) được giữ nguyên vẹn.
- Chưa tạo commit Git hay triển khai lên môi trường bên ngoài để chờ xác nhận từ người dùng.
