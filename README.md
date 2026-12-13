# Anh Ngữ Miss Trang

Ứng dụng web trợ lý số khép kín cho lớp học tiếng Anh tiểu học (Cambridge YLE: **Pre A1 Starters**, **A1 Movers**, **A2 Flyers** và **Global Success**). Giáo viên và trợ giảng dùng chung dữ liệu điểm danh, giao bài, học phí và báo cáo phụ huynh; học sinh luyện tập qua ảnh đại diện và PIN; phụ huynh xem nhật ký học và mã VietQR qua một link riêng tư.

## Tính năng chính

- **Vận hành lớp học:** Điểm danh nhanh 1 chạm, tag nhận xét & sao, quỹ học bù, tính học phí theo tháng hoặc gói buổi, tạo mã VietQR cục bộ và xác nhận thanh toán.
- **Kho học liệu & giáo án:** Cây bài học Cambridge YLE 3 cấp độ, trình chiếu lớp học, chấm thi thử 15 Khiên, soạn giáo án Cambridge YLE & Global Success với phiếu in A4, đáp án riêng và gợi ý câu hỏi AI (tùy chọn).
- **Cổng học sinh & phụ huynh:** Học sinh đăng nhập bằng avatar + PIN 4 số để làm 4 mini-game tự chấm và ghi âm Speaking 30 giây; phụ huynh mở báo cáo không cần mật khẩu qua token riêng.
- **Theo dõi & sao lưu:** Dashboard 8 chỉ số, xuất Excel 4 sheet, snapshot SQLite bằng `VACUUM INTO` và sao lưu mã hóa AES-256-GCM ngoài máy chủ.

## Công nghệ sử dụng

- **Framework:** Next.js 15 (App Router), React 19, TypeScript
- **Giao diện:** Tailwind CSS 4, design tokens & shared primitives (`src/components/ui`)
- **Cơ sở dữ liệu:** SQLite qua `node:sqlite` (`DatabaseSync`, yêu cầu Node.js 24+)
- **Kiểm tra & tiện ích:** Zod, Vitest, ESLint, ExcelJS, `qrcode`

## Chạy thử trên máy cá nhân

Yêu cầu **Node.js 24 trở lên** và **npm 10 trở lên**. Từ thư mục dự án, chạy trong PowerShell:

```powershell
if (!(Test-Path -LiteralPath .env.local)) {
  Copy-Item .env.example .env.local
  node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
}
npm ci
```

Nếu vừa tạo `.env.local`, dán chuỗi hex vừa sinh vào `SESSION_SECRET`. Sau đó chạy:

```powershell
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000). Khi bảng nhân sự còn trống, SQLite tự tạo dữ liệu mẫu. Xem thông tin tài khoản dùng thử tại [Hướng dẫn khởi chạy & tài khoản mẫu](docs/getting-started.md).

## Các lệnh thường dùng

| Lệnh | Mục đích |
| --- | --- |
| `npm run dev` | Chạy máy chủ phát triển Next.js (cổng `3000`) |
| `npm run lint` | Kiểm tra ESLint và quy chuẩn token màu design system |
| `npm run typecheck` | Kiểm tra kiểu TypeScript (`tsc --noEmit`) |
| `npm test` | Chạy bộ kiểm thử đơn vị và tích hợp (Vitest) |
| `npm run test:watch` | Chạy Vitest ở chế độ theo dõi thay đổi |
| `npm run build` | Biên dịch bản production Next.js |
| `npm start` | Chạy bản production đã build (cổng `3000`) |
| `npm run backup:sqlite` | Tạo snapshot SQLite kiểm tra toàn vẹn & mã hóa `.db.enc` |
| `npm run restore:sqlite` | Giải mã, kiểm tra và khôi phục bản sao `.db.enc` ra tệp mới |

## Cấu trúc thư mục

```text
.
├── .github/        # CI workflow, PR template và workflow bảo trì tham chiếu
├── docs/           # Tài liệu khởi chạy, tính năng, kiến trúc, design system, triển khai
├── notes/          # Nhật ký quyết định kỹ thuật và tiến độ theo ngày
├── plans/          # Kế hoạch triển khai và nghiệm thu theo module
├── public/         # Tài nguyên tĩnh, manifest và service worker
├── scripts/        # Script sao lưu / khôi phục SQLite mã hóa
├── src/
│   ├── app/        # App Router pages, layouts và API Route Handlers
│   ├── components/ # Giao diện giáo viên, học sinh, phụ huynh và UI primitives
│   └── lib/        # Repository SQLite, xác thực, học phí, VietQR, AI và kiểm thử
└── supabase/       # Schema SQL tham chiếu cho PostgreSQL + RLS
```

## Tài liệu dự án

| Tài liệu | Nội dung |
| --- | --- |
| [Hướng dẫn khởi chạy](docs/getting-started.md) | Cấu hình local, tài khoản mẫu, kiểm thử và build |
| [Danh mục tính năng](docs/function-list.md) | Tiến độ triển khai, nghiệp vụ và kế hoạch theo giai đoạn |
| [Thiết kế hệ thống](docs/tech-stack.md) | Kiến trúc, mô hình dữ liệu, luồng nghiệp vụ, API và phân quyền |
| [Design system](docs/design-guidelines.md) | Nhận diện, token màu, component dùng chung và `/design-system` |
| [Triển khai & sao lưu](docs/deployment.md) | Demo công khai, thử riêng tư, cấu hình AI, sao lưu và khôi phục |
| [Quy trình đóng góp](CONTRIBUTING.md) | Quy chuẩn GitFlow, đặt tên nhánh, commit và phát hành |

## Quy trình phát triển (GitFlow)

Repo áp dụng **GitFlow chuẩn**:

- `main`: Mã nguồn ổn định dùng cho phát hành, luôn gắn tag phiên bản SemVer (`vX.Y.Z`). Không commit trực tiếp.
- `develop`: Nhánh tích hợp chính cho các tính năng và bản sửa lỗi trước khi cắt release. Không commit trực tiếp.
- `feature/*`, `fix/*`, `docs/*`, `chore/*`: Tách từ `develop`, mở Pull Request về `develop` khi hoàn tất và vượt qua CI (`lint`, `typecheck`, `test`, `build`).
- `release/vX.Y.Z`: Tách từ `develop` để chốt phiên bản, kiểm thử và merge vào cả `main` (kèm tag) và `develop`.
- `hotfix/*`: Tách từ `main` để xử lý sự cố khẩn trên production, sau đó merge vào cả `main` (kèm tag) và `develop`.

Xem chi tiết lệnh thao tác và quy ước commit tại [CONTRIBUTING.md](CONTRIBUTING.md).
