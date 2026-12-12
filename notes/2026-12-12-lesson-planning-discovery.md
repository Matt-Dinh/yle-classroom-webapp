# 2026-12-12 — Khảo sát luồng soạn giáo án

- Giáo viên hiện soạn trước từng buổi, dùng AI qua chat, tạo tệp để in và giữ tệp trên máy cá nhân. Nhu cầu là giảm việc lặp lại khi soạn, giữ nội dung có thể chỉnh sửa trong hệ thống và tìm lại để dùng cho buổi khác.
- Kho Học liệu YLE (`/library`) có Unit, mục tiêu, ngữ pháp, từ vựng và bản in flashcard. Màn hình `/today` đã có lớp, ngày dạy và liên kết Unit. Hai màn hình là điểm tích hợp cần xem xét khi chốt phạm vi.
- Đường lưu dữ liệu hiện tại là `node:sqlite`. Nút sao lưu tạo tệp trong `data/backups` trên máy chủ. Workflow định kỳ hiện dùng `pg_dump` cho PostgreSQL nên không sao lưu cơ sở SQLite đang chạy. Phải kiểm tra nơi lưu bản sao SQLite và khả năng phục hồi trước khi coi ứng dụng là nơi giữ giáo án chính.

## Yêu cầu đã xác nhận

- Lưu giáo án cho giáo viên, in phiếu A4 riêng cho học sinh và xem đáp án riêng.
- Tìm lại theo cấp YLE hoặc chủ đề và theo lớp hoặc ngày dạy ngay từ bản đầu.
- AI tạo câu hỏi và đáp án từ dàn ý giảng dạy đã có.
- Tạo bài mới và cho phép dán nội dung từ tài liệu cũ để dùng lại.
- Kho giáo án cần hỗ trợ cả Cambridge YLE và Tiếng Anh tiểu học theo chương trình Việt Nam.

`/today` chỉ tự tạo buổi khi mở trang cho ngày hiện tại. Luồng soạn trước cần cho phép lưu lớp và ngày dạy dự kiến mà không phụ thuộc vào việc buổi học đã tồn tại trong `sessions`.

## Nguồn về Tiếng Anh tiểu học

- [Quyết định 3588/QĐ-BGDĐT](https://xaydungchinhsach.chinhphu.vn/quyet-dinh-so-3588-qd-bgddt-ve-bo-sach-giao-khoa-giao-duc-pho-thong-su-dung-thong-nhat-toan-quoc-119251227145448874.htm) chọn Kết nối tri thức với cuộc sống để sử dụng thống nhất toàn quốc từ năm học 2026–2027. [Danh mục sách lớp 1–5](https://fileth.hcm.edu.vn/data/doc/2026/thnguyenanninh/2026_3/19/nantb-danh-muc-sgk-lop-1-2-3-4-5-bo-sach-ket-noi-tri-thuc-voi-cuoc-song-duoc-sd_193202613.pdf) xác nhận các sách Tiếng Anh Global Success của Nhà xuất bản Giáo dục Việt Nam.
- [Chương trình GDPT 2018](https://moet.gov.vn/content/tintuc/Lists/News/Attachments/8421/chuong-trinh-tong-the-ctgdpt-2018.pdf#page=8) quy định Ngoại ngữ 1 tự chọn ở lớp 1–2, bắt buộc ở lớp 3–5. [Bản ký Thông tư 101/2026/TT-BGDĐT](https://cdn.thuvienphapluat.vn/uploads/tvpldatanew/ban-an/ngngoctram/2026-12-03/Thong-tu-101-2026-TT-BGDDT.pdf#page=3) có hiệu lực 15/01/2027, quy định dạy Tiếng Anh từ lớp 1 đối với các lớp chọn Tiếng Anh làm Ngoại ngữ 1 và có lộ trình riêng cho các cơ sở chưa đáp ứng (lớp 1 từ 2028–2029, lớp 2 từ 2029–2030).

## Quyết định đã duyệt ngày 2026-12-12

- Người dùng chọn kế hoạch triển khai chuẩn. [Kế hoạch](../plans/261212-1351-soan-giao-an/plan.md) · [Thiết kế đã duyệt](../plans/reports/261212-1349-brainstorm-soan-giao-an.md)

- Dùng một kho giáo án chung cho Cambridge YLE và Global Success. Giáo viên chọn cấp độ YLE và có thể liên kết Unit sẵn có. Với Global Success, giáo viên chọn khối 1–5 và nhập Unit hoặc tên bài theo sách đang dạy. Khối học và lớp dạy cụ thể là hai trường độc lập.
- Giáo viên có thể dán nội dung bài cũ vào bài mới. AI dùng dàn ý giáo viên nhập để tạo câu hỏi và đáp án. Giáo viên có thể tìm lại theo chương trình, cấp độ YLE hoặc khối, chủ đề, lớp và ngày dạy.
- Phiếu học sinh bản đầu in A4 và dùng nội dung dạng chữ với ba dạng câu hỏi gồm chọn đáp án, điền từ và trả lời ngắn. Giáo án và đáp án được xem riêng.
