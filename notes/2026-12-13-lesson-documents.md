# 2026-12-13 — Tài liệu trong Kho giáo án

- Mỗi tệp tạo một giáo án. Chọn nhiều tệp để gắn chung chương trình, chủ đề, lớp và ngày. Tối đa 25 MB mỗi tệp. Chỉ giáo viên có quyền tải lên, đọc, tải xuống và lưu.
- Bảng SQLite `lesson_documents` lưu tệp gốc và bản DOCX chỉnh sửa gần nhất. Cả hai đi cùng bản sao lưu SQLite. Nhân bản giáo án sao chép cả hai, dung lượng cơ sở dữ liệu tăng tương ứng. Dùng chung `revision` với phần thông tin và phiếu để ngăn hai tab ghi đè nhau.
- Trình duyệt mở DOC, DOCX, PPT, PPTX, PDF, XLSX, TXT UTF-8, JPG/JPEG, PNG và WebP. PPTX có chế độ trình chiếu. XLSX xem 500 dòng × 50 cột đầu của từng trang. PDF dùng trình đọc của trình duyệt. Tệp phức tạp có thể khác bố cục trong Microsoft Office.
- DOCX có thể sửa trực tiếp rồi tải lại dưới dạng DOCX. Phiên bản 1.9.0 của `@eigenpal/docx-editor-react` đã được npm đánh dấu deprecated. Kiểm tra khả năng mở và lưu lại tài liệu có bảng, ảnh và tiếng Việt khi thay thư viện.
- Kiểm thử bằng SQLite riêng với các tệp mẫu, gồm DOC và PPT tạo bằng Microsoft Office. Bản DOCX sửa đã mở lại được và tệp gốc khớp từng byte.
- Kho giáo án và màn hình tài liệu dùng hết bề rộng sau thanh điều hướng. Word tự tính thu phóng theo chiều rộng trang và khung xem, không chỉnh lề trong tệp. `FullscreenPanel` mở toàn màn hình trên phần tử gốc để giữ các menu Word và PowerPoint. Khi trình duyệt chặn yêu cầu, khung xem phủ kín tab. Giữ nguyên trình soạn thảo khi chuyển chế độ để tránh mất bản nháp.
