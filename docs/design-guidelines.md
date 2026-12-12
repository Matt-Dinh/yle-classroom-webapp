# Design system Anh Ngữ Miss Trang

[Trang mẫu trong app](http://localhost:3000/design-system) hiển thị component thật với CSS của ứng dụng. Chạy `npm run dev` để mở trang mẫu.

## Nhận diện

- **Logo** dùng chân dung hoạt hình Miss Trang từ ảnh tham chiếu. Dùng `BrandMark` trong giao diện và `APP_NAME` cho tên sản phẩm. Tên trường/lớp cấu hình trong dữ liệu là thông tin riêng của cơ sở.
- **Giấy sáng và xanh lá tươi** là nền và màu hành động chính. Dùng `leaf` cho nút và tiến độ, `brand` cho chữ và đường viền có nhấn. Xanh biển nhạt đánh dấu thao tác nghe. Vàng dành cho sao, khiên và điểm nhấn trong luồng học. Màu trạng thái luôn đi kèm nhãn.
- **Baloo 2** dùng cho tiêu đề và điều khiển bài luyện. **Plus Jakarta Sans** dùng cho nội dung, bảng và form. **JetBrains Mono** dùng cho mã và IPA. Dùng `tabular-nums` để căn các cột tiền, điểm và thời gian.
- **Nút nổi** có bóng đáy thấp và lún nhẹ khi nhấn. Thẻ bài luyện dùng một góc nhỏ hơn ba góc còn lại. Các trạng thái tương tác phải đọc được ở chế độ giảm chuyển động.

Cách dùng xanh lá làm màu nhận diện và nút bấm nổi tham khảo [tài liệu thiết kế Duolingo](https://blog.duolingo.com/hub/design/).

## Dùng trong tính năng mới

Các trang quản lý dùng chiều rộng có sẵn trong `TeacherShell` với lề 16 px trên máy tính và 12 px trên điện thoại. Tránh thêm giới hạn chiều rộng cho cả trang. Hộp thoại và bản xem trước phiếu in có thể giữ kích thước riêng.

| Nhu cầu | Thành phần hoặc token |
| --- | --- |
| Bấm để thực hiện hoặc mở trang | `Button` và `ButtonLink` trong `src/components/ui/sunny.tsx`. `tone` chọn primary, secondary, audio hoặc reward. Dùng `play` cho nút lớn của trẻ. |
| Khối nội dung | `Panel` cho khối nhóm. Dùng `ss-tile` cho thẻ nhiệm vụ hay đáp án. Thẻ có thể bấm dùng nút hoặc liên kết native. |
| Xem toàn màn hình | `FullscreenPanel` giữ thanh tiêu đề, nút thoát và nội dung khi chuyển chế độ. Dùng `group-data-[expanded=true]/viewer:flex-1` cho vùng xem co giãn. |
| Form | `TextField` khi nhập một dòng. Dùng `ss-field` với select hoặc textarea có nhãn. Hiện lỗi ngay cạnh trường và cho phép thử lại. |
| Tiến độ | `Progress` có nhãn và giá trị đọc được. |
| Cấp độ YLE và trạng thái | Tái sử dụng các badge trong `src/components/ui/badges.tsx`. |
| Bố cục và màu | Chọn theo vai trò từ `src/app/design-tokens.css`, ví dụ `bg-page`, `bg-surface`, `text-ink`, `text-ink-muted`, `border-line`, `rounded-control` và `rounded-panel`. |

Tái sử dụng component trước khi viết Tailwind riêng. Dùng thang khoảng cách mặc định theo bước 4 px. Ưu tiên mục tiêu chạm từ 44 px trong luồng quản lý và từ 56 px trong bài luyện. Kiểm tra chữ thường đạt 4,5:1 trên nền thực tế, Tab có focus rõ và thanh cố định chừa chỗ trên màn hình hẹp. Dùng nhãn tiếng Việt ngắn theo hành động.

`npm run lint` từ chối mã hex, màu Tailwind mặc định và màu tùy ý phổ biến trong mã UI. Palette của minh họa, metadata trình duyệt và ảnh chia sẻ được quản lý ở tệp tương ứng. Nếu bổ sung primitive, cập nhật trang mẫu bằng chính component thật và dùng nó trong tính năng. Cập nhật hướng dẫn này khi thay đổi quy ước dùng chung.
