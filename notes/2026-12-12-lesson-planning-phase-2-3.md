# 2026-12-12 — Phiếu A4, AI và sao lưu SQLite

- Phiếu và đáp án dùng cùng `worksheet_json` và phiên bản lưu của giáo án. Bản ghi giai đoạn 1 mở thành phiếu rỗng. Yêu cầu sửa cũ thiếu `worksheet` giữ phiếu đã lưu. Trang in chỉ nhận nội dung phiếu học sinh.
- AI dùng OpenAI Chat Completions với Structured Outputs, kiểm tra câu theo cùng schema Zod và lưu lượt gọi theo giáo viên/ngày Việt Nam trong SQLite. `LESSON_AI_API_KEY` bật tính năng khi app chạy riêng, chế độ demo công khai tắt AI. Môi trường local chưa có khóa cho tính năng này.
- Sao lưu dùng SQLite `VACUUM INTO` và tạo tệp mã hóa cho nơi lưu đã cấu hình. Khôi phục kiểm tra khóa, tính toàn vẹn và tạo tệp SQLite mới. Môi trường hiện tại chưa có nơi lưu ngoài máy được chọn.
- Lint, kiểm tra kiểu, 51 ca Vitest và build production đạt. Chrome tạo phiếu mẫu hai chương trình, xuất PDF A4 một và năm trang, giữ nội dung khi OpenAI giả lập trả lỗi, và xác minh phân quyền. Đã mở giáo án, phiếu, đáp án, bài nhân và lớp từ SQLite khôi phục trên bản build riêng.
- Giai đoạn 2–3 đang chờ thử OpenAI với khóa thật và dàn ý giáo viên, thử hai buổi trên máy in đang dùng, cùng cấu hình và xác minh đích sao lưu ngoài máy.

[Kế hoạch và tiêu chí nghiệm thu](../plans/261212-1351-soan-giao-an/plan.md)
