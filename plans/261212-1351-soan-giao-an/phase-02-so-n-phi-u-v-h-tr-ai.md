---
phase: 2
title: Soạn phiếu và hỗ trợ AI
status: in-progress
effort: ''
priority: P2
dependencies:
  - 1
---

# Giai đoạn 2 — Soạn phiếu và hỗ trợ AI

## Mục tiêu

Giáo viên soạn phiếu thủ công hoặc nhận đề xuất từ AI. Cô sửa và lưu câu hỏi kèm đáp án, sau đó mở giáo án, in phiếu A4 hoặc xem đáp án riêng.

## Thiết kế

- Lưu hướng dẫn và danh sách câu theo thứ tự hiển thị trong `worksheet_json`. Dùng một schema Zod chung cho trình soạn, lưu và kiểm tra đầu ra AI. Mỗi câu có ID, đề bài và dữ liệu theo dạng. Câu chọn đáp án có danh sách lựa chọn với một lựa chọn đúng. Câu điền từ có chỗ trống và đáp án. Câu trả lời ngắn có đáp án mẫu. Số thứ tự tính từ vị trí hiện tại, áp dụng cho cả phiếu và đáp án.
- `POST /api/lesson-plans/generate` yêu cầu quyền `teacher`. Route nhận dàn ý, mục tiêu, chương trình, cấp hoặc khối, Unit/bài và thông tin từ vựng hoặc mẫu câu, cùng dạng và số lượng câu được yêu cầu. Bối cảnh Cambridge có thể bổ sung dữ liệu Unit từ kho đã gắn. Bối cảnh Global Success lấy nội dung cô cung cấp cho Unit hoặc bài đang dạy.
- Dùng một tích hợp AI phía máy chủ với model, khóa và hạn mức cấu hình. Giới hạn độ dài và số câu ở đầu vào, hạn mức gọi theo giáo viên và thời gian chờ nhà cung cấp. Kiểm tra JSON đầy đủ, số câu, dạng câu và đáp án hợp lệ trước khi trả bản xem trước. Xác thực và kiểm tra hạn mức trước khi gọi dịch vụ. Lỗi phản hồi được quy đổi thành thông báo có thể xử lý tại màn soạn.
- AI trả bản xem trước. Giáo viên chọn dùng, sửa và lưu qua luồng của giai đoạn 1. Màn soạn giữ nội dung đang chỉnh khi gọi AI thất bại. Hiển thị phản hồi của dịch vụ và nội dung dán dưới dạng văn bản. Chỉ gửi nội dung bài cần để tạo câu. Giữ khóa AI trong cấu hình máy chủ và ghi mã lỗi phù hợp vào log.

## Các bước triển khai

1. Bổ sung schema phiếu vào `src/lib/lesson-plans.ts`. Kiểm tra chiều dài, định dạng câu và sự tương ứng giữa đáp án với lựa chọn. Cho thêm, sửa, xóa và đổi thứ tự câu trong bản đang soạn. Cô có thể dán hướng dẫn và từng câu từ phiếu cũ vào các trường soạn. Lưu phiếu và đáp án cùng nhau trong một lần ghi.
2. Tích hợp route AI và cấu hình phía máy chủ. So sánh ví dụ cho mỗi chương trình để chọn nhà cung cấp và model trong hạn mức. Màn hình cho chọn dạng và số lượng, hiện tiến độ, lỗi và phần gợi ý có thể duyệt. Nút tạo câu tránh gửi lặp trong một yêu cầu đang chạy. Giáo viên có thể tiếp tục soạn tay khi thiếu cấu hình, hết hạn mức hoặc gặp lỗi dữ liệu.
3. Tạo chế độ **Xem giáo án**, **In phiếu A4** và **Xem đáp án** từ bài đã lưu. Trang động dành cho giáo viên và kiểm tra phiên tại máy chủ. Dữ liệu trình bày của phiếu học sinh chỉ gồm hướng dẫn, câu hỏi, lựa chọn và chỗ làm bài. Khi phân trang, giữ câu hỏi và lựa chọn gần nhau trong khả năng hiển thị. Dùng trình duyệt để xem trước, in hoặc lưu PDF.
4. Kiểm tra luồng soạn tay độc lập, luồng chọn gợi ý, in và mở đáp án. Dùng phản hồi AI giả lập để kiểm chứng trường hợp đúng, sai dạng, thiếu đáp án, quá thời gian chờ và bị giới hạn. Dùng dàn ý mẫu của mỗi chương trình để kiểm tra chất lượng trước khi bật thử.

## Điểm sửa dự kiến

- Mở rộng `src/lib/lesson-plans.ts`, `src/lib/db/lesson-plan-repository.ts`, trang chi tiết và form soạn của giai đoạn 1.
- Thêm `src/app/api/lesson-plans/generate/route.ts`, phần tích hợp AI chỉ chạy trên máy chủ dưới `src/lib/` và mô tả biến cấu hình trong `.env.example`.
- Thêm chế độ in dưới `src/app/(teacher)/library/lessons/[id]/`, CSS dành cho bản in và kiểm thử schema, route dưới `src/`.

## Tiêu chí nghiệm thu

- [x] Tạo thủ công và sinh được câu chọn đáp án, điền từ, trả lời ngắn. Sau khi sửa hoặc đổi thứ tự câu, đáp án giữ đúng câu tương ứng.
- [ ] Tạo câu đúng dạng và số lượng từ một dàn ý Cambridge và một dàn ý Global Success có khối và Unit tự nhập. Giáo viên xác nhận câu phù hợp với nội dung buổi dạy.
- [x] Lỗi dịch vụ, hết hạn mức, sai cấu trúc hoặc chưa cấu hình đều giữ nguyên nội dung đang soạn. Có thể sửa và lưu phiếu thủ công. Người dùng có phiên giáo viên hợp lệ mới gọi được dịch vụ AI.
- [x] Dữ liệu tải cho phiếu A4 chỉ gồm phần học sinh. Đáp án là chế độ riêng dành cho giáo viên. Văn bản dài, nhiều trang và có dấu tiếng Việt hiển thị đọc được trong bản xem trước và PDF.

## Rủi ro

- Đầu ra AI có thể đúng schema nhưng sai kiến thức hoặc lệch trình độ. Dàn ý và dữ liệu Unit là đầu vào, giáo viên duyệt nội dung trước khi thêm vào phiếu.
- Trang động và kiểm tra phiên bảo vệ giáo án và đáp án. Service worker hiện chỉ cache tài nguyên tĩnh, phù hợp với luồng truy cập trực tuyến này. Kiểm tra khi đăng xuất rồi mở lại đường dẫn.

## Xác minh ngày 12/12/2026

- Kiểm thử tự động dùng phản hồi OpenAI giả lập cho Cambridge YLE và Global Success. Luồng gọi dịch vụ thật và đánh giá chất lượng câu hỏi cần `LESSON_AI_API_KEY` trong môi trường riêng và dàn ý của giáo viên.
- Chrome đã xác minh soạn ba dạng câu, duyệt từng gợi ý, giữ phần đang soạn khi dịch vụ lỗi và xem đáp án đúng thứ tự. Phiếu mẫu ngắn xuất một trang A4 và phiếu dài có dấu tiếng Việt xuất năm trang A4.
- Giáo viên có thể mở phần soạn tay, phiếu A4 và đáp án ngay trong bản local. [Hướng dẫn bật AI](../../docs/deployment.md#bật-gợi-ý-câu-hỏi-ai)
