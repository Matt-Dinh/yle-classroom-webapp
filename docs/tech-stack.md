# 2. Kiến trúc Hệ thống & Bộ Công nghệ Dự kiến (Tech Stack)

Bộ công nghệ dưới đây được lựa chọn có chủ đích cho **4 ràng buộc thực tế** của dự án:
1. **1 lập trình viên (~10,5h/tuần × 16 tuần = 168h):** Cần 1 codebase thống nhất (Full-stack TypeScript), ít boilerplate, phát triển MVP trong 4 tuần.
2. **Chi phí năm 1 ≤ 1.200.000 VNĐ:** Tận dụng tối đa Free Tier bền vững, không phát sinh chi phí ẩn theo lượt bấm của học sinh.
3. **Chống lệ thuộc "người hùng":** Dùng stack phổ biến nhất hiện nay (dễ đọc, dễ tài liệu hóa, dễ thuê freelancer hỗ trợ nếu cần), có backup độc lập & dự phòng mất mạng.
4. **Đa thiết bị & Trải nghiệm 3 bên:** Mượt trên iPhone/iPad/Laptop của GV; tải ≤ 3 giây trong Zalo WebView cho PH; hoạt động trơn tru trên iPad/điện thoại cho trẻ 6–11 tuổi.

---

## 1. Sơ đồ Kiến trúc Tổng thể

```mermaid
flowchart TB
    subgraph Clients["3 Bề mặt Người dùng (1 Responsive Web App + PWA)"]
        T["Giáo viên & Trợ giảng\nMobile · iPad · Laptop\n(PWA Offline Cache)"]
        K["Học sinh (6–11 tuổi)\nAvatar + PIN 4 số\nMini-game · Audio · Ghi âm"]
        P["Phụ huynh\nZero-Login 1 Link qua Zalo\nBáo cáo · 15 Khiên · VietQR"]
    end

    subgraph App["Next.js 15 App Router (Vercel — Full-stack TypeScript)"]
        UI["UI Layer\nTailwind CSS v4 · shadcn/ui · Motion"]
        SA["Server Actions & Route Handlers\nZod Validation · Rate Limit · RBAC"]
        GEN["Domain Utilities\nVietQR Encoder · ExcelJS · Print/PDF"]
    end

    subgraph Data["Supabase Platform (Singapore Region — độ trễ thấp về VN)"]
        PG[("PostgreSQL + RLS\nSingle Source of Truth")]
        AUTH["Supabase Auth\n(GV & Trợ giảng)"]
        STOR["Supabase Storage\nẢnh Flashcard · MP3 · Speaking"]
    end

    subgraph Ops["Tự động hóa & Dịch vụ Phụ trợ"]
        TTS["Azure Speech / Google TTS\n(en-GB Pre-generated MP3)"]
        GHA["GitHub Actions Cron\n• Daily pg_dump Backup\n• Weekly Excel Email\n• Cleanup Audio > 60d"]
        MAIL["Resend Email\nGửi sao lưu Chủ nhật cho GV"]
        UP["UptimeRobot + Sentry\nGiữ DB luôn thức & cảnh báo lỗi"]
    end

    T & K & P --> UI
    UI --> SA
    SA --> GEN
    SA --> PG & AUTH & STOR
    SA -.->|Chỉ gọi khi tạo từ mới| TTS
    GHA --> PG & STOR
    GHA --> MAIL
    UP -.-> App & PG
```

---

## 2. Chi tiết Bộ Công nghệ Đề xuất

| Tầng công nghệ | Công nghệ đề xuất | Vai trò & Lý do lựa chọn cho domain YLE |
| :--- | :--- | :--- |
| **Framework chính** | **Next.js 15 (App Router) + React 19 + TypeScript** | 1 repo duy nhất cho UI + Backend (Server Actions/API). **Server Components** giúp Cổng Phụ huynh tải cực nhanh (≤ 3s) trên Zalo WebView; TypeScript đồng bộ kiểu dữ liệu từ DB lên UI giúp giảm lỗi tính học phí. |
| **UI & Styling** | **Tailwind CSS v4 + shadcn/ui (Radix UI)** | Xây nhanh giao diện quản trị chuẩn chỉnh, sạch, dễ bảo trì; tùy biến hoàn toàn theo Design Tokens cho 3 chế độ (GV / Trẻ em / Phụ huynh). |
| **Hiệu ứng & Trải nghiệm Trẻ em** | **Motion (Framer Motion) + `canvas-confetti`** | Tạo phản hồi sinh động cho trẻ 6–11 tuổi (lật Flashcard, nhảy sao, mở huy hiệu, vòng quay gọi tên) mà vẫn mượt 60fps trên máy tầm trung; tự động tắt chuyển động nếu thiết bị bật `prefers-reduced-motion`. |
| **State & Form** | **TanStack Query + React Hook Form + Zod** | **Optimistic Update** giúp thao tác điểm danh 1 chạm / cộng sao phản hồi tức thì (0ms) dù Wi-Fi chập chờn; **Zod** kiểm tra dữ liệu dùng chung cả Frontend & Server Actions. |
| **Database & Auth** | **Supabase (PostgreSQL + Auth + Storage + RLS)** | CSDL quan hệ (ACID) là xương sống cho **Single Source of Truth** (Điểm danh → Học phí 0% sai lệch). **Row Level Security (RLS)** bảo vệ dữ liệu học phí khỏi vai trò Trợ giảng ngay tại tầng DB. Chọn **Region Singapore (`ap-southeast-1`)** cho tốc độ tốt nhất từ Việt Nam. |
| **ORM / Query** | **Drizzle ORM** *(hoặc Supabase JS SDK + Generated Types)* | Khuyến nghị dùng **Supabase JS SDK + `supabase gen types`** để tận dụng tối đa RLS tự động & giảm lớp trung gian khi solo dev; quản lý schema bằng **Supabase SQL Migrations** lưu trong Git. |
| **PWA & Offline trên lớp** | **Serwist (Service Worker) + Cache API** | Cài lên màn hình chính iPad/điện thoại như app thật (0đ phí App Store); tự động cache sẵn bộ ảnh & audio MP3 của Unit đang dạy để **rớt mạng giữa giờ vẫn chiếu Flashcard mượt**. |
| **Phát âm Cambridge (`en-GB`)** | **Azure Speech TTS (`en-GB-SoniaNeural` / `MaisieNeural`)** hoặc **Google Cloud TTS (`en-GB`)** | **Kiến trúc Pre-generate:** Chỉ gọi TTS 1 lần duy nhất khi GV thêm/import từ mới rồi lưu file MP3 64kbps lên Storage → **không tốn tiền mỗi lần bé nghe**, phát tức thì, và cho phép GV upload file MP3 giáo trình gốc nếu muốn. |
| **VietQR Học phí** | **Chuẩn EMVCo VietQR (Render local bằng `qrcode`)** | Sinh mã VietQR động điền sẵn STK + số tiền + nội dung chuyển khoản hoàn toàn nội bộ (0đ, không sợ chết API bên thứ 3), có thể tải thành ảnh PNG để phụ huynh quét từ thư viện ảnh trên App Ngân hàng. |
| **Excel & In ấn PDF** | **ExcelJS** (Export nhiều sheet) · **PapaParse** (Import CSV) · **`@react-pdf/renderer` / `@media print`** | Xuất file `.xlsx` đẹp, đủ sheet (HS, Điểm danh, Học phí, Kết quả YLE) bằng 1 chạm; in PDF Flashcard & Phiếu 15 Khiên sắc nét chuẩn khổ A4 không tốn tài nguyên server. |
| **Ghi âm Speaking (P2)** | **Web MediaRecorder API** (`audio/webm` + fallback `audio/mp4` cho iOS/iPadOS) | Thu âm trực tiếp trên trình duyệt điện thoại/iPad (15–30 giây, ~120KB/file); kiến trúc mở sẵn lớp adapter để GĐ sau cắm **Azure Pronunciation Assessment** (chấm phát âm theo âm vị cho trẻ em) mà không cần sửa DB. |
| **Backup & Automation** | **GitHub Actions Cron + Resend Email** | Khắc phục điểm yếu của Supabase Free Tier *(không có auto-backup)*: chạy `pg_dump` hàng ngày + gửi file Excel học phí & danh sách HS về email GV mỗi tối Chủ nhật + tự dọn audio Speaking cũ > 60 ngày. |
| **Hosting & Giám sát** | **Vercel + UptimeRobot + Sentry (Free Tier)** | Deploy tự động theo từng commit Git; **UptimeRobot** ping nhẹ định kỳ giúp **Supabase Free không bị tự động tạm ngủ (pause)** sau 7 ngày ít truy cập; **Sentry** báo lỗi về email chồng ngay khi có sự cố. |

---

## 3. Chiến lược Bảo mật & Quyền truy cập cho 4 Vai trò (Bảo vệ Trẻ em)

> [!IMPORTANT]
> Dữ liệu trẻ em tiểu học (tên, tuổi, giọng nói, lịch sử học) và dữ liệu học phí cần được phân tách rạch ròi ngay từ kiến trúc:

1. **Giáo viên (`teacher`) & Trợ giảng (`ta`):**
   - Xác thực qua **Supabase Auth** (Email + Password / Magic Link).
   - Bảo vệ bằng **PostgreSQL RLS**: Vai trò `ta` chỉ có quyền `SELECT/INSERT/UPDATE` trên `attendance`, `session_comments`, `class_stars`; bị **chặn tuyệt đối ở tầng Database** với `tuition_invoices`, `tuition_payments`, và cài đặt ngân hàng.
2. **Học sinh (`student` — 6–11 tuổi):**
   - Không yêu cầu email cá nhân. Truy cập qua link mã lớp `/play/[class_slug]` → chọn tên ngắn + Avatar → nhập **PIN 4 số** (lưu dạng hash `scrypt/bcrypt` trên DB).
   - Server Action kiểm tra PIN có **Rate-limit** (tối đa 5 lần sai / 10 phút) và cấp `HttpOnly, SameSite=Lax` signed cookie session chỉ truy cập đúng bài tập & kho sao của bé đó.
3. **Phụ huynh (`parent` — Zero-Login trên Zalo):**
   - Mỗi học sinh có 1 **Parent Token** ngẫu nhiên độ dài 21 ký tự (`nanoid`, chống đoán mò) gắn vào URL `/p/[token]`.
   - Trang chạy bằng **Next.js Server Component** truy vấn đúng dữ liệu công khai được phép của 1 học sinh đó (ẩn danh sách lớp và thông tin các bé khác).
   - GV có nút **"Đổi link mới"** (revoke token cũ ngay lập tức) nếu phụ huynh lỡ chia sẻ nhầm link vào nhóm công khai.

---

## 4. Lược đồ Cơ sở dữ liệu Cốt lõi (ERD — Single Source of Truth)

Thiết kế gồm **12 bảng chuẩn hóa gọn nhẹ**, chia rõ **6 bảng lõi GĐ1 (MVP)** và **6 bảng mở rộng GĐ2–GĐ3** để triển khai cuốn chiếu không bị cồng kềnh:

```mermaid
erDiagram
    profiles ||--o{ classes : "teaches"
    classes ||--o{ enrollments : "has"
    students ||--o{ enrollments : "joins"
    classes ||--o{ sessions : "schedules"
    yle_units ||--o{ sessions : "taught_in"
    sessions ||--o{ attendance_records : "tracks"
    students ||--o{ attendance_records : "marks"
    students ||--o{ tuition_invoices : "billed"
    yle_units ||--o{ vocab_items : "contains"
    sessions ||--o{ homework_assignments : "assigns"
    homework_assignments ||--o{ practice_logs : "completed_by"
    students ||--o{ practice_logs : "submits"
    students ||--o{ mock_exam_results : "scores"
    students ||--o{ speaking_submissions : "records"

    profiles {
        uuid id PK
        text role "teacher | ta"
        text full_name
        jsonb settings "8_tags, bank_vietqr, tuition_rules"
    }
    classes {
        uuid id PK
        text name
        text slug UK
        text yle_level "starters | movers | flyers"
        text billing_mode "monthly | session_pack"
        int fee_per_unit
        jsonb schedule_json
    }
    students {
        uuid id PK
        text full_name
        text english_name
        text avatar_id
        text pin_hash
        text parent_token UK
        text parent_name
        text parent_phone
        int total_stars
        int makeup_credits
        text status "active | paused | archived"
    }
    sessions {
        uuid id PK
        uuid class_id FK
        uuid unit_id FK
        date session_date
        text session_type "regular | makeup | holiday"
        boolean homework_assigned
    }
    attendance_records {
        uuid id PK
        uuid session_id FK
        uuid student_id FK
        text status "present | excused | unexcused | makeup | paused"
        text_array quick_tags
        text custom_note
        int session_stars
    }
    tuition_invoices {
        uuid id PK
        uuid student_id FK
        text billing_period
        int billable_sessions
        int base_amount
        int adjustment_amount
        text adjustment_reason
        int final_amount
        text status "draft | sent | pending_verify | paid"
        timestamptz paid_at
    }
    yle_units {
        uuid id PK
        text yle_level "starters | movers | flyers"
        int unit_number
        text title
        text grammar_focus
    }
    vocab_items {
        uuid id PK
        uuid unit_id FK
        text word
        text ipa
        text meaning_vi
        text image_url
        text audio_url
        text example_sentence
    }
    practice_logs {
        uuid id PK
        uuid assignment_id FK
        uuid student_id FK
        int score_percent
        jsonb missed_vocab_ids
        int stars_earned
        timestamptz completed_at
    }
    mock_exam_results {
        uuid id PK
        uuid student_id FK
        text yle_level
        date exam_date
        int listening_shields "1-5"
        int rw_shields "1-5"
        int speaking_shields "1-5"
        text teacher_summary
    }
```

> [!TIP]
> **Mẹo triển khai GĐ1 nhanh (Tuần 3–6):** Chỉ cần tạo trước 6 bảng cốt lõi (`profiles`, `classes`, `students`, `enrollments`, `sessions`, `attendance_records`, `tuition_invoices`) là đã chạy Pilot MVP hoàn chỉnh! Các bảng `yle_units`, `vocab_items`, `practice_logs`, `mock_exam_results` bổ sung nối tiếp ở GĐ2–GĐ3 qua migration mà không phá vỡ dữ liệu cũ.

---

## 5. So sánh nhanh Lý do chọn Stack này thay vì Phương án khác

| Tiêu chí | **Next.js + Supabase (Khuyến nghị)** | Firebase (Firestore + Hosting) | No-code (AppSheet / Glide) |
| :--- | :---: | :---: | :---: |
| **Liên thông Điểm danh ↔ Học phí (ACID)** | Rất mạnh (PostgreSQL quan hệ chuẩn) | Khó đối soát/báo cáo tổng hợp (NoSQL) | Rất dễ sai logic khi có ngoại lệ nghỉ bù |
| **Trải nghiệm Game cho trẻ 6–11 tuổi** | Tùy biến 100% (Audio, animation, nút to) | Tùy biến 100% | Cứng nhắc, khó làm game tương tác vui |
| **Cổng Phụ huynh Zero-Login trên Zalo** | Tải cực nhanh nhờ SSR, miễn phí không giới hạn user | Tốt, nhưng cần cấu hình thêm SSR | Thường thu phí theo số lượng người dùng (Per-seat) |
| **Chi phí năm 1 (30–80 HS)** | **~500k – 1,2 triệu VNĐ/năm** | ~1 – 2 triệu/năm | 6 – 15 triệu/năm (tăng mạnh khi thêm PH/HS) |
| **Sở hữu dữ liệu & Export Excel 1 chạm** | 100% làm chủ SQL + xuất Excel tùy biến | Khó export định dạng chuẩn | Phụ thuộc nền tảng đóng |

---

## 6. Dự toán Chi phí Vận hành (Khớp Ngân sách ≤ 1,2 Triệu VNĐ/Năm)

| Hạng mục | Giai đoạn Năm 1 (30–80 HS) | Khi Scale 2x (100–200 HS — Kịch bản 1) |
| :--- | :--- | :--- |
| **Tên miền (`.com` / `.vn`)** | ~300.000 – 450.000 VNĐ/năm | ~300.000 – 450.000 VNĐ/năm |
| **Hosting Web App (Vercel)** | 0đ (Hobby Free — đủ cho dự án gia đình/nội bộ) | ~500.000 VNĐ/tháng (Pro nếu cần SLA thương mại) |
| **Database & Storage (Supabase)** | 0đ (Free: 500MB DB + 1GB Storage — đủ > 5 năm dữ liệu + > 50 Unit nén gọn) | ~625.000 VNĐ/tháng (Pro: 8GB DB + Auto Daily Backup tích hợp) |
| **Audio TTS Anh-Anh (`en-GB`)** | 0đ – 200.000 VNĐ/năm (Azure/Google Free Tier + Pre-generate) | ~200.000 VNĐ/năm |
| **Backup Automation & Email** | 0đ (GitHub Actions + Resend Free 3.000 mail/tháng) | 0đ |
| **Giám sát (UptimeRobot + Sentry)** | 0đ (Free Tier) | 0đ |
| **TỔNG DỰ KIẾN** | **~500.000 – 650.000 VNĐ/năm** *(dư ~550k quỹ dự phòng API/AI)* | Mở rộng mượt khi doanh thu lớp đã tăng 1,5–2x |

---

## 7. Cấu trúc Thư mục Dự án Đề xuất (Gọn & Chuẩn hóa)

```text
yle-classroom-app/
├── src/
│   ├── app/
│   │   ├── (teacher)/          # Giao diện Giáo viên & Trợ giảng (Mobile-first + Desktop)
│   │   │   ├── today/          # B1–B3: Lịch hôm nay, điểm danh 1 chạm, giao bài
│   │   │   ├── classes/        # Quản lý lớp & hồ sơ học sinh
│   │   │   ├── tuition/        # Tự động tính học phí & mã VietQR
│   │   │   ├── library/        # Kho 3 cấp độ YLE + Chế độ trình chiếu Classroom
│   │   │   ├── exams/          # Thi thử 15 Khiên & xuất phiếu năng lực
│   │   │   ├── dashboard/      # 8 chỉ số sức khỏe lớp học Xanh–Đỏ
│   │   │   └── settings/       # Tag nhận xét, ngân hàng, Export Excel, HDSD 1 trang
│   │   ├── play/[classSlug]/   # Cổng Học sinh (Avatar + PIN 4 số + Mini-games)
│   │   ├── p/[parentToken]/    # Cổng Phụ huynh (Zero-Login trên Zalo + VietQR)
│   │   └── api/                # Export Excel, Cron triggers, Audio upload
│   ├── components/
│   │   ├── ui/                 # Design System primitives (shadcn/ui customized)
│   │   ├── teacher/            # AttendanceRow, QuickTagPicker, VietQRCard...
│   │   ├── student/            # PinPad, FlashcardDeck, ListenTapGame, StarBurst...
│   │   └── parent/             # ShieldMeter15, ZaloCopyButton, ReportTimeline...
│   ├── lib/
│   │   ├── supabase/           # Client, Server, Admin & Generated DB types
│   │   ├── vietqr.ts           # Tạo mã VietQR thuần EMVCo
│   │   ├── billing.ts          # Engine tính học phí (monthly / session_pack)
│   │   └── shields.ts          # Logic quy đổi điểm → 1–5 Khiên Cambridge YLE
│   └── hooks/                  # useOfflineUnitCache, useAudioPlayer, useRecorder
├── supabase/migrations/        # SQL migrations + RLS policies
└── .github/workflows/          # daily-backup.yml, weekly-excel-email.yml
```
