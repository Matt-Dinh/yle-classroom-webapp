# Hướng dẫn khởi chạy Anh Ngữ Miss Trang

Hướng dẫn chạy thử ứng dụng với dữ liệu mẫu trên máy cá nhân và kiểm tra bản build Next.js.

## 1. Yêu cầu hệ thống

- **Node.js 24 trở lên**, có sẵn module `node:sqlite`.
- **npm 10 trở lên**.

## 2. Cài đặt và chạy local

1. Nếu chưa có `.env.local`, sao chép [tệp cấu hình mẫu](../.env.example). Sinh khóa phiên riêng và điền vào `SESSION_SECRET` trong `.env.local`. Khóa cần ít nhất 32 ký tự.

   ```powershell
   Copy-Item .env.example .env.local
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

2. Cài các phụ thuộc theo lockfile và chạy máy chủ phát triển.

   ```powershell
   npm ci
   npm run dev
   ```

3. Mở [trang chủ](http://localhost:3000). Giáo viên và trợ giảng mở **Đăng nhập**. Học sinh chọn lớp đang mở trên trang chủ, sau đó chọn ảnh đại diện và nhập PIN. Phụ huynh mở link riêng do giáo viên gửi.

Cơ sở dữ liệu mặc định là `data/yle-classroom.db`. Khi bảng tài khoản nhân sự còn trống, ứng dụng khởi tạo tài khoản và dữ liệu mẫu cho ba cấp **Pre A1 Starters**, **A1 Movers** và **A2 Flyers**. Đặt `SQLITE_DB_PATH` nếu cần dùng tệp riêng cho một đợt thử.

## 3. Tài khoản dùng thử

| Vai trò | Đường dẫn | Thông tin đăng nhập | Phạm vi |
| --- | --- | --- | --- |
| Giáo viên | `/login` | `lan.teacher@yle.vn` / `Teacher@123` | Quản lý lớp và lịch học, điểm danh, học phí, kho học liệu và giáo án, thi thử, dashboard, xuất Excel và sao lưu |
| Trợ giảng | `/login` | `minh.ta@yle.vn` / `Assistant@123` | Xem lịch học, điểm danh, nhận xét, xem lớp và kho học liệu, chấm thi thử và Speaking. Dữ liệu học phí, doanh thu và link riêng của phụ huynh được ẩn. |
| Học sinh | `/play/starters-01` | Chọn ảnh đại diện và nhập PIN `1234` | Lật thẻ, Nghe–Chọn, Xếp chữ, Đọc–Chọn Đúng/Sai và ghi âm Speaking tối đa 30 giây |
| Phụ huynh | `/p/ph-minhanh-st01-demo` | Mở link riêng, không cần mật khẩu | Xem buổi học, kết quả Khiên gần nhất, tải ảnh VietQR PNG và báo đã chuyển khoản |

Giáo viên mở **Kho học liệu → Giáo án** (`/library/lessons`) để soạn bài, làm phiếu A4 và xem đáp án. Nút **Giáo án** trong **Hôm nay** mở danh sách theo lớp và ngày đang xem.

### Xếp lịch học

Giáo viên mở **Lịch học** (`/schedule`), chọn tuần và bấm **Thêm ca** hoặc một khoảng trống. Chọn lớp, ngày, giờ bắt đầu và kết thúc, loại ca thường hoặc học bù. Để lặp hàng tuần, chọn các thứ và ngày kết thúc, sau đó kiểm tra số buổi trước khi lưu. Lịch lặp tối đa 52 tuần mỗi lần tạo. Hệ thống kiểm tra trùng giờ giữa tất cả lớp, hai ca liền giờ được phép.

Chọn một ca để sửa giờ hoặc hủy. Với chuỗi lặp, có thể chọn một buổi hoặc các buổi tiếp theo cùng thứ, những buổi đã dời riêng được giữ. Ca quá khứ hoặc đã điểm danh hay giao bài được khóa để bảo toàn dữ liệu. Từ ca hôm nay có thể mở **Điểm danh**. Trợ giảng xem lịch và điểm danh theo quyền sẵn có, chỉ giáo viên thay đổi lịch.

Mô tả lịch bằng chữ trong thẻ lớp và trên trang chủ không tự tạo ca. Với dữ liệu cũ, mở **Lớp học → Xếp lịch**, đối chiếu mô tả và tự nhập lịch cần dùng. Buổi cũ chưa có giờ xuất hiện dưới **Chưa có giờ**. Bổ sung giờ cho buổi chưa ghi nhận trước khi điểm danh hoặc xếp trùng lớp và ngày. Với buổi đã ghi nhận mà thiếu giờ, lịch hiển thị cảnh báo để giáo viên tự đối chiếu. Mở **Hôm nay** không còn tự tạo buổi cho mọi lớp.

Nút điền nhanh tài khoản mẫu xuất hiện ngoài chế độ production hoặc khi build với `NEXT_PUBLIC_DEMO_MODE=true`. Bản build production vẫn tạo tài khoản mẫu nếu bảng tài khoản trống. Dùng thông tin đăng nhập và dữ liệu trên cho bản thử. [Hướng dẫn triển khai demo](deployment.md)

## 4. Kiểm thử và build

```powershell
npm run typecheck   # Kiểm tra kiểu TypeScript
npm run lint        # Kiểm tra ESLint
npm test            # Chạy bộ kiểm thử Vitest
npm run build       # Build production
npm start           # Chạy bản production vừa build
```

`npm run dev` dùng thư mục `.next-dev`. `npm run build` và `npm start` dùng `.next`. Hai lệnh phục vụ mặc định cùng dùng cổng 3000. Dùng `npm start -- --port 34128` để chạy bản build bên cạnh máy chủ phát triển.

## 5. Tài liệu liên quan

- [Danh mục tính năng và tình trạng triển khai](function-list.md)
- [Thiết kế hệ thống](tech-stack.md)
- [Design system Anh Ngữ Miss Trang](design-guidelines.md)
- [Triển khai, cấu hình AI, sao lưu và khôi phục SQLite](deployment.md)
