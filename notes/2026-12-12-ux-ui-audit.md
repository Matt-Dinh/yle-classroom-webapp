# Rà soát UX/UI Sunny Shield YLE — 12/12/2026

Rà soát mã nguồn bản làm việc, gồm kho giáo án đang phát triển. Thử trực tiếp trên Chromium với SQLite mẫu riêng: đăng nhập giáo viên, điểm danh ở 390 px, hộp thoại tạo lớp, PIN và thẻ từ vựng của học sinh, phiếu phụ huynh. Chưa kiểm tra trên thiết bị iOS/Android thật, trong Zalo hoặc bằng trình đọc màn hình. Các phát hiện về lỗi mạng dựa trên mã nguồn. Nguồn đối chiếu: [Vercel Web Interface Guidelines](https://raw.githubusercontent.com/vercel-labs/web-interface-guidelines/main/command.md), [WCAG 2.2](https://www.w3.org/TR/WCAG22/) và [design system của dự án](../docs/design-guidelines.md).

## Phát hiện theo tệp

### Giáo viên

- `src/components/teacher/today-attendance-client.tsx:60` — P1. Điểm danh, sao và ghi chú giữ trong state đến lúc bấm lưu. Đã thấy `Có mặt` đổi thành `Nghỉ phép` trên demo. Bảo toàn bản nháp qua tải lại, hiện trạng thái chưa lưu theo buổi và giữ dữ liệu khi gửi lỗi. Khi lưu lại, đồng bộ học phí và giao bài cần tránh ghi trùng.
- `src/components/teacher/today-attendance-client.tsx:93` — P1. “Tất cả có mặt” ghi đè cả các dòng đã đánh dấu nghỉ hoặc học bù. Hiện số dòng sẽ đổi và cho hoàn tác, hoặc mặc định chỉ áp dụng cho dòng chưa điểm danh nếu bổ sung trạng thái đó.
- `src/components/teacher/today-attendance-client.tsx:189` — P1. Toast báo đã sao chép dù clipboard từ chối. Chỉ hiện thành công sau khi ghi xong, cung cấp nội dung có thể chọn để sao chép thủ công.
- `src/components/teacher/today-attendance-client.tsx:369` — P1. Tên bị cắt ngay ở 390 px vì tên, nhóm sao và trạng thái cùng một hàng. Để tên và trạng thái ở hàng chính, chuyển sao và nhận xét xuống hàng phụ.
- `src/components/teacher/today-attendance-client.tsx:408` — P2. Nút xoay vòng chỉ đọc “Có mặt” và phải đi tuần tự qua các trạng thái. Cung cấp lựa chọn trực tiếp, đọc tên học sinh kèm trạng thái, giữ thao tác “Có mặt” nhanh.
- `src/components/teacher/today-attendance-client.tsx:472` — P1. Nút lưu ở cuối danh sách. Hiện thanh hành động khi có thay đổi, chừa chỗ cho điều hướng dưới, đưa “Giao bài” thành lựa chọn có chủ đích.
- `src/components/teacher/today-attendance-client.tsx:211` — P2. Toast chưa công bố kết quả lưu cho trình đọc màn hình. Hàng mở rộng và tag đã chọn cũng cần `aria-expanded` và `aria-pressed` ở dòng 360, 431. Ghi chú ở dòng 448 dùng placeholder làm nhãn.
- `src/components/teacher/classes-client.tsx:349` — P2. Ô tìm học sinh chỉ có placeholder. Bảng ở dòng 357 cuộn ngang, nên ưu tiên tên, lớp và thao tác hồ sơ trên khổ hẹp.
- `src/components/teacher/classes-client.tsx:440` — P1. Đã mở “Tạo lớp mới” và thử Escape. Hộp vẫn mở, focus chưa được đưa vào hộp. Nút đóng không tên, các nhãn liền kề chưa liên kết với trường. Dùng chung mẫu dialog có tên, focus được giữ trong hộp và trả lại nút mở khi đóng. Áp dụng cho hộp nhập CSV/thêm học sinh (495, 578), học liệu (346, 394, 430), thi thử (261) và kiểm tra vòng đời focus của hộp VietQR (244).
- `src/components/teacher-shell.tsx:83` — P2. Trạng thái mục đang mở chỉ thể hiện bằng màu. Thêm `aria-current`, liên kết bỏ qua điều hướng và đích focus ở `main` (182). Thanh dưới (188) cần khoảng đệm safe area và khoảng cuộn tương ứng khi thêm thanh lưu.
- `src/components/teacher/lesson-editor.tsx:76` — P1. Giáo án có thể dài, bản đang nhập giữ trong state, điều hướng hoặc tải lại có thể làm mất nội dung. Lưu bản nháp riêng theo giáo án; dùng cơ chế xử lý xung đột sẵn có ở dòng 107. Nếu chưa lưu nháp, yêu cầu xác nhận trước khi bỏ chỉnh sửa có thay đổi (284).
- `src/components/teacher/library-client.tsx:31` và `src/components/teacher/tuition-client.tsx:26` — P2. Bộ lọc lưu cục bộ. Đồng bộ bộ lọc chính với query string để tải lại và dùng Back giữ đúng ngữ cảnh, theo mẫu bộ lọc kho giáo án hiện có.
- `src/components/teacher/classroom-presenter-client.tsx:205` — P2. Flashcard dùng `role="button"` và xử lý Enter riêng, hành vi Space bị chi phối bởi phím tắt toàn màn hình. Dùng nút native, tránh xử lý trùng phím, kiểm tra Enter/Space mỗi lần lật đúng một lần.
- `src/components/teacher/classroom-presenter-client.tsx:105` — P2. Vòng quay đổi tên nhiều lần trước kết quả. Với giảm chuyển động, hiện thẳng tên được chọn và công bố kết quả một lần.

### Học sinh

- `src/components/student/kid-portal-client.tsx:185` — P1. PIN thất bại do mạng có thể để lại 4 số và không có hướng dẫn. Cho thử lại ngay, phân biệt lỗi PIN và lỗi kết nối. Kiểm tra trình duyệt xác nhận phím `1` không điền số dù bấm được nút “Số 1”. Thêm input số được gắn nhãn, vẫn giữ phím chạm, công bố tiến độ nhập và lỗi (505, 517, 536).
- `src/components/student/kid-portal-client.tsx:269` — P1. Khi API trả lỗi, màn hoàn thành vẫn báo thưởng 2 sao. Giữ kết quả vừa làm và hiện “Chưa lưu kết quả” kèm nút thử lại. Chỉ hiện sao sau khi nhận xác nhận lưu, chống cộng trùng khi thử lại.
- `src/components/student/kid-portal-client.tsx:423` — P1. Gửi bản ghi có xử lý phản hồi lỗi HTTP, thiếu phản hồi khi kết nối bị ngắt hoặc phản hồi không đọc được. Giữ bản ghi, cho phát lại và gửi lại, công bố trạng thái đang gửi/đã gửi/chưa gửi.
- `src/components/student/kid-portal-client.tsx:642` — P2. Danh sách nhiệm vụ dùng `div` làm tiêu đề, 5 mục có trọng số gần nhau. Đưa một bài đề xuất lên trước, dùng heading thật, rút nhãn thành “Nghe và chọn hình”, “Ghép chữ”, “Luyện nói”.
- `src/components/student/kid-portal-client.tsx:696` — P2. Thanh tiến độ chỉ biểu diễn bằng độ rộng, có `transition-all` ngoài nhóm giảm chuyển động. Dùng `progress` hoặc thanh có tên và giá trị, kèm “Câu 2/5”; chỉ chuyển động thuộc tính cần thiết và tôn trọng giảm chuyển động (758, 816, 894).
- `src/app/globals.css:93` — P1. Chữ trắng trên xanh lá `#58CC02` đạt 2,09:1; trên xanh dương `#1CB0F6` đạt 2,44:1 (106). Cả hai dưới 3:1 ngay cả cho chữ lớn. Dùng chữ tối trên nền hiện tại hoặc nền đậm hơn khi cần chữ trắng. Kiểm cả hover, active và focus. Nút xanh dùng chung với link bài ôn của phụ huynh.

### Phụ huynh

- `src/app/p/[parentToken]/page.tsx:114` — P2. Danh sách từ nằm trước nút mở bài ôn (150). Ưu tiên nhận xét gần nhất và “Mở bài ôn cho con” ở đầu trang, sau đó đến danh sách từ. Thêm lối nhảy “Xem học phí” khi kỳ có khoản cần xử lý. Giữ các thao tác chính 44–48 px theo design system.
- `src/components/parent/parent-tuition-card.tsx:30` — P1. Báo đã chuyển khoản không có phản hồi lỗi từ API hoặc mạng. Hiện đang gửi, đã gửi để đối soát, hoặc chưa gửi và cho thử lại; công bố thay đổi qua live region. Đây là trạng thái báo cho giáo viên, trạng thái xác nhận thanh toán cần nhãn riêng.
- `src/components/parent/parent-tuition-card.tsx:109` — P1. Luôn báo đã sao chép nội dung chuyển khoản, kể cả khi clipboard không khả dụng. Hiện thành công theo kết quả thao tác và cho chọn văn bản thủ công.
- `src/components/parent/parent-tuition-card.tsx:82` — P3. Thêm kích thước nội tại và lazy loading cho ảnh VietQR dưới màn hình đầu, giữ alt đang có. Mở rộng vùng chạm của liên kết lưu ảnh (87).
- `src/components/ui/badges.tsx:147` — P2. Thiếu trình đọc giọng nói thì thao tác nghe im lặng. Hiện hướng dẫn hoặc phương án đọc chữ khi thiết bị thiếu hỗ trợ. Kiểm tra phát lại thật trên trình duyệt Zalo trước khi chốt phương án.

## Hướng cải tiến và tiêu chí nghiệm thu

| Thứ tự | Phạm vi | Kiểm tra đạt |
| --- | --- | --- |
| 1 | Bảo vệ dữ liệu và phản hồi đúng | Tải lại giữa buổi điểm danh hoặc soạn giáo án khôi phục bản nháp hay cảnh báo trước khi mất; lỗi mạng khi lưu bài, bản ghi hoặc báo chuyển khoản có trạng thái rõ và nút thử lại; lỗi clipboard có cách sao chép thủ công. |
| 2 | Điểm danh trên điện thoại và điều khiển bằng bàn phím | Ở 360/390 px, nhận đúng học sinh qua tên đầy đủ, sửa một trạng thái và lưu ngay; hộp thoại đóng bằng Escape và trả focus; nhập PIN bằng phím số, Backspace hoặc chạm; nội dung thao tác chính đạt tương phản WCAG AA. |
| 3 | Làm rõ bước tiếp theo | Học sinh tìm được bài đề xuất, biết đang ở câu nào và bài đã được ghi nhận chưa. Phụ huynh từ link Zalo tìm được nhận xét, bài ôn và đường dẫn đến học phí từ màn hình đầu. Kiểm tra ở Chrome Android, Safari iOS và Zalo trong một buổi thử ngắn. |

Nên giữ hai sắc thái trong design system: Indigo cho giáo viên/phụ huynh, màu và hình minh họa cho trẻ. [Seesaw](https://help.seesaw.me/hc/en-us/articles/203729445-Navigating-Seesaw-as-a-family-member) đưa bài gần đây cùng nhận xét giáo viên lên trang đầu của gia đình. [Cambridge Presentation Plus](https://www.cambridge.org/sites/default/files/media/documents/ventures4e-transitions-sands-sb-wb-unit8.pdf#page=12) đặt phát audio và hiện đáp án ngay tại nội dung trình chiếu. Ở Sunny Shield, hai mẫu này tương ứng với việc đưa nhận xét và bài ôn lên đầu phiếu phụ huynh, đồng thời để phát âm và lật nghĩa ngay trên thẻ trình chiếu.
