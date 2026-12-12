# Triển khai bản dùng thử công khai

Bản dùng thử chạy Next.js trên Node.js 24 và dùng một tệp SQLite riêng. Lần chạy đầu tiên tạo ba lớp mẫu, tài khoản giáo viên và trợ giảng, bài luyện tập, phiếu học phí và dữ liệu phụ huynh.

## Khởi chạy bằng Cloudflare Quick Tunnel

1. Dùng một bản checkout sạch dành riêng cho demo và chạy `npm ci`. Chọn một cổng loopback chưa được dùng.
2. Chạy `cloudflared tunnel --url http://127.0.0.1:34127` và lấy URL HTTPS được cấp.
3. Thiết lập biến môi trường trong PowerShell và build ứng dụng.

   ```powershell
   $env:NEXT_PUBLIC_APP_URL = 'https://<ten-tunnel>.trycloudflare.com'
   $env:NEXT_PUBLIC_DEMO_MODE = 'true'
   $env:SQLITE_DB_PATH = Join-Path $PWD 'data/demo.sqlite'
   $env:SESSION_SECRET = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
   npm run build
   npm start -- --hostname 127.0.0.1 --port 34127
   ```

4. Mở URL HTTPS và kiểm tra `/api/health`. Trang `/login` có nút điền tài khoản giáo viên và trợ giảng. Cổng học sinh ở `/play/starters-01` dùng PIN `1234`. Cổng phụ huynh mẫu ở `/p/ph-minhanh-st01-demo`.

Mã QR học phí ở chế độ demo chứa nội dung minh họa. Các lượt truy cập dùng chung cơ sở dữ liệu demo. URL hoạt động trong thời gian máy chủ Next.js và tunnel cùng chạy. Dừng hai tiến trình để gỡ bản dùng thử.
