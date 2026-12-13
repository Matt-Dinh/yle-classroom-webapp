# Triển khai và sao lưu Anh Ngữ Miss Trang

Ứng dụng chạy Next.js trên Node.js 24 và dùng SQLite. Bản dùng thử công khai và buổi thử giáo án riêng tư dùng các tệp SQLite riêng. Khi khởi tạo tệp mới, ứng dụng tạo ba lớp mẫu, tài khoản giáo viên và trợ giảng, bài luyện tập, phiếu học phí và dữ liệu phụ huynh.

## Khởi chạy bằng Cloudflare Quick Tunnel

1. Dùng một bản checkout sạch dành riêng cho demo và chạy `npm ci`. Chọn một cổng loopback chưa được dùng và đường dẫn tới một tệp SQLite mới dành riêng cho demo.
2. Chạy `cloudflared tunnel --url http://127.0.0.1:34127` và lấy URL HTTPS được cấp.
3. Thiết lập biến môi trường trong PowerShell và build ứng dụng.

   ```powershell
   $env:NEXT_PUBLIC_APP_URL = 'https://<ten-tunnel>.trycloudflare.com'
   $env:NEXT_PUBLIC_DEMO_MODE = 'true'
   $env:SQLITE_DB_PATH = Join-Path $PWD 'data/demo.sqlite'
   $env:SESSION_SECRET = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
   npm run build
   npm start -- --hostname 127.0.0.1 --port 34127
   ```

4. Mở URL HTTPS và kiểm tra `/api/health`. Trang `/login` có nút điền tài khoản giáo viên và trợ giảng. Cổng học sinh ở `/play/starters-01` dùng PIN `1234`. Cổng phụ huynh mẫu ở `/p/ph-minhanh-st01-demo`.

Mã QR học phí ở chế độ demo chứa nội dung minh họa. Các lượt truy cập dùng chung cơ sở dữ liệu demo. URL hoạt động trong thời gian máy chủ Next.js và tunnel cùng chạy. Dừng hai tiến trình để gỡ bản dùng thử.

Nút điền nhanh dùng `NEXT_PUBLIC_DEMO_MODE` từ lúc build. Ứng dụng vẫn tạo tài khoản mẫu khi bảng tài khoản trống, kể cả trong bản build production đã tắt nút điền nhanh. Chỉ đưa dữ liệu mẫu vào bản công khai.

## Dùng thử luồng giáo án trên SQLite riêng

Dùng một bản checkout thử riêng và cài phụ thuộc bằng `npm ci`. Từ checkout đó, chạy bản build trên một cổng loopback còn trống và chọn tệp SQLite riêng cho đợt thử.

```powershell
$env:NEXT_PUBLIC_APP_URL = 'http://127.0.0.1:34128'
$env:NEXT_PUBLIC_DEMO_MODE = 'false'
$env:SQLITE_DB_PATH = Join-Path $PWD 'data/lesson-pilot.sqlite'
$env:SESSION_SECRET = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
npm run build
npm start -- --hostname 127.0.0.1 --port 34128
```

Trong bản thử, đăng nhập bằng tài khoản giáo viên mẫu. Dùng một dàn ý Cambridge YLE và một dàn ý Global Success đã bỏ thông tin cá nhân. Với mỗi buổi, ghi thời gian từ khi mở dàn ý đến khi có bản in. So sánh với thời gian của quy trình chat và tạo tệp trước đây. Kiểm tra phiếu A4 nhiều trang trên trình duyệt và máy in cô dùng, đáp án riêng, tìm lại theo lớp/ngày và nhân bản sang buổi mới. Bản thử với mẫu bài thật nên chạy riêng tư trên loopback.

## Bật gợi ý câu hỏi AI

Đặt `LESSON_AI_API_KEY` trong biến môi trường máy chủ hoặc `.env.local` của bản chạy riêng rồi khởi động lại. Model mặc định là `gpt-4.1-mini`. `LESSON_AI_MODEL` có thể chọn model khác hỗ trợ Structured Outputs trên Chat Completions. `LESSON_AI_DAILY_LIMIT` mặc định 20 lượt mỗi giáo viên mỗi ngày theo giờ Việt Nam. `LESSON_AI_TIMEOUT_MS` mặc định 15000. [Tài liệu Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=chat)

Dùng tài khoản giáo viên để mở một giáo án. Nhập dàn ý, chọn dạng và số câu trong **Phiếu bài tập**, rồi bấm **Tạo gợi ý bằng AI**. Duyệt câu và đáp án trước khi lưu. Yêu cầu gửi sang dịch vụ gồm dạng và số câu, chủ đề, mục tiêu, dàn ý, hoạt động và thông tin chương trình. Với giáo án Cambridge YLE có gắn Unit, yêu cầu còn gồm tiêu đề Unit, trọng tâm ngữ pháp và tối đa 30 mục từ kèm câu mẫu. Dùng dàn ý đã bỏ dữ liệu cá nhân. Khi chưa có khóa hoặc khi app chạy ở chế độ demo công khai, giáo viên vẫn dùng được luồng soạn tay.

## Sao lưu SQLite ngoài máy chạy ứng dụng

Ứng dụng và tác vụ sao lưu cần cùng một `SQLITE_DB_PATH` tuyệt đối trên ổ lưu bền vững. Xác nhận đường dẫn trong cấu hình của tiến trình Next.js và kiểm tra tệp đã tồn tại. Tạo một bản sao trước mỗi lần nâng cấp cơ sở dữ liệu đang sử dụng.

1. Chuẩn bị một thư mục riêng tư **bên ngoài máy chạy ứng dụng** rồi gắn ổ mạng hoặc cấu hình thư mục đồng bộ đến nơi đó. Dùng đường dẫn tuyệt đối trong `SQLITE_BACKUP_DIR`. Trên Windows, dùng đường dẫn UNC cho tác vụ chạy nền nếu ký tự ổ đĩa chỉ có trong phiên đăng nhập tương tác. Cấp quyền đọc và ghi cho tài khoản chạy tác vụ cùng người phụ trách khôi phục.
2. Tạo `SQLITE_BACKUP_KEY` gồm 32 byte ngẫu nhiên ở dạng 64 ký tự hex. Giữ khóa trong cấu hình riêng của tài khoản chạy tác vụ và lưu một bản riêng trong trình quản lý bí mật. Khi đổi khóa, giữ khóa cũ đến khi các bản dùng khóa đó hết hạn. Ví dụ tạo khóa trong phiên PowerShell hiện tại:

   ```powershell
   $env:SQLITE_BACKUP_KEY = node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

3. Chạy `npm run backup:sqlite` từ thư mục dự án. Tác vụ đọc biến môi trường của tiến trình hoặc tệp `.env` và `.env.local`. Tệp đang dùng được chụp bằng `VACUUM INTO`, kiểm tra toàn vẹn, mã hóa AES-256-GCM, rồi công bố dưới đuôi `.db.enc` sau khi ghi xong. Nút **Sao lưu** trên giao diện vẫn tạo bản SQLite cục bộ trong `data/backups`. [SQLite VACUUM INTO](https://sqlite.org/lang_vacuum.html)
4. Lập lịch chạy lệnh trên hằng ngày bằng Windows Task Scheduler hoặc cron trong môi trường dùng thật. Đặt thư mục làm việc, cấu hình ba biến `SQLITE_DB_PATH`, `SQLITE_BACKUP_DIR`, `SQLITE_BACKUP_KEY` cho tài khoản tác vụ, và lưu log vào nơi riêng tư. Dùng mã thoát và dòng `OK` hoặc `ERROR` để theo dõi. Với thư mục đồng bộ, kiểm tra thêm tệp đã xuất hiện ở máy đích và mở được bằng quy trình khôi phục dưới đây.
5. Có thể bắt đầu với 30 bản ngày và điều chỉnh theo dung lượng. Chỉ dọn bản vượt thời hạn sau khi xác nhận có bản gần nhất đã đồng bộ và một bản đã qua diễn tập khôi phục. Giữ bản trước nâng cấp đến khi xác minh xong dữ liệu sau nâng cấp.

## Diễn tập khôi phục SQLite

Chọn một bản `.db.enc` đã có ở đích, đặt khóa tương ứng và dùng một đường dẫn SQLite mới trong thư mục riêng tư trên ổ cục bộ. Ổ đích cần hỗ trợ hard link, chẳng hạn NTFS. Lệnh xác thực bản mã, kiểm tra SQLite rồi công bố tệp mới theo cách bảo vệ tệp hiện có.

```powershell
npm run restore:sqlite -- '\\may-sao-luu\thu-muc-rieng\yle-backup-<thoi-diem>.db.enc' '.\data\lesson-restore-check.sqlite'
$env:SQLITE_DB_PATH = Join-Path $PWD 'data/lesson-restore-check.sqlite'
npm start -- --hostname 127.0.0.1 --port 34129
```

Kiểm tra bài gốc và bài nhân bản, phiếu A4, đáp án và dữ liệu lớp. Ghi lại thời điểm của bản vừa khôi phục. Để thử cách phát hiện lỗi, chạy tác vụ bằng cấu hình kiểm thử trỏ đến một thư mục đích không tồn tại, kiểm tra mã thoát khác 0 và dòng `ERROR`, rồi chạy lại với đường dẫn đúng. Khi cần quay về phiên bản ứng dụng trước, dừng tiến trình dùng thật, giữ tệp dữ liệu hiện tại và dùng bản sao trước nâng cấp với bản build phù hợp trên đường dẫn đã kiểm tra.

## Workflow PostgreSQL tham chiếu

Workflow GitHub Actions dành cho PostgreSQL chạy theo lịch 02:00 giờ Việt Nam khi `ENABLE_AUTOMATED_BACKUPS=true`. Workflow dùng `SUPABASE_DB_URL` và `BACKUP_ENCRYPTION_KEY` để chạy `pg_dump` và lưu artifact đã mã hóa. Sau đó, nó dùng `APP_URL` và `CRON_SECRET` để gọi `POST /api/maintenance/cleanup`. Giá trị `CRON_SECRET` phải khớp cấu hình máy chủ. Để sao lưu cơ sở dữ liệu ứng dụng hiện tại, dùng lệnh SQLite ở trên. [Workflow](../.github/workflows/daily-backup.yml)
