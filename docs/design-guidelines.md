# 3. Design System Chính thức: "Duolingo × Untitled UI" (`shadcn/ui` + Tailwind CSS v4)

> **Định hướng đã chốt:** Kết hợp **2 chuẩn mực thiết kế hàng đầu thế giới** trên cùng một nền tảng code **`shadcn/ui` + Tailwind CSS v4**:
> - **Untitled UI Precision (Bề mặt Giáo viên & Phụ huynh):** Nền trắng tinh & xám lạnh siêu sạch (`#FFFFFF` / `#F9FAFB`), viền hairline `1px` (`#EAECF0`), tiết chế chỉ 1 màu chủ đạo **Indigo `#4F46E5`**, badge chấm tròn tối giản — mang lại cảm giác chuyên nghiệp, sắc nét, đáng tin cậy tuyệt đối.
> - **Duolingo Playful Minimalism (Bề mặt Học sinh 6–11 tuổi & Trình chiếu Lớp học):** Nền trắng tinh (`#FFFFFF`), viền cấu trúc rõ `2px` (`#E5E5E5`), bảng màu rực rỡ có mục đích (*Feather Green* `#58CC02`, *Macaw Blue* `#1CB0F6`, *Bee Yellow* `#FFC800`), nút bấm **3D Tactile Press** (`box-shadow: 0 4px 0`) và minh họa vector đồng bộ.

---

## 1. Kiến trúc 2 Sắc thái — 1 Nền tảng Sạch (*Clean Canvas Architecture*)

| Khía cạnh | Surface A & C: **Giáo viên & Phụ huynh** *(Chuẩn Untitled UI)* | Surface B: **Học sinh 6–11t & Classroom** *(Chuẩn Duolingo)* |
| :--- | :--- | :--- |
| **Nền trang (Canvas)** | `#F9FAFB` (Gray-50) + Card `#FFFFFF` | Trắng tinh khiết `#FFFFFF` (nhiều khoảng trắng, chống rối mắt) |
| **Viền (Borders)** | Hairline `1px solid #EAECF0` | Cấu trúc rõ `2px solid #E5E5E5` (*Swan Border*) |
| **Đổ bóng (Elevation)** | Subtle SaaS Shadow `0 1px 2px rgba(16,24,40,0.05)` | Hard 3D Lip `0 4px 0 <darker-tint>` (lún phẳng khi bấm) |
| **Bo góc (Radius)** | `8px` (nút/input) · `12px` (card) · `9999px` (dot-badge) | `16px` (nút 3D) · `20px` (thẻ đáp án & Flashcard) |
| **Vùng chạm tối thiểu** | `40px–44px` (Mobile: `44px–48px`) | `56px–64px` (Ô đáp án mini-game `≥ 140px`) |
| **Icon & Hình ảnh** | 100% **Lucide Icons** (`stroke-width: 1.75px`) — **Không dùng Emoji** | Bộ **Flat Vector SVG đồng bộ** (Avatar, Động vật, Khiên, Sao) |

---

## 2. Hệ Màu sắc (*Dual-Precision Palette*)

### 2.1 Bề mặt Giáo viên & Phụ huynh *(Untitled UI Neutrals + Brand Indigo)*
| Token | Hex | Ứng dụng |
| :--- | :---: | :--- |
| `--bg-page` | `#F9FAFB` | Nền trang tổng thể (sạch, hiện đại, sáng sủa) |
| `--bg-card` | `#FFFFFF` | Nền Card, Bảng điểm danh, Phiếu Phụ huynh |
| `--bg-muted` | `#F2F4F7` | Nền input hover, dòng bảng phụ, pill trung tính |
| `--border-subtle` | `#EAECF0` | Viền card, đường phân tách bảng (1px sắc nét) |
| `--border-strong` | `#D0D5DD` | Viền nút phụ (Secondary Button), ô nhập liệu |
| `--ink-900` | `#101828` | Tiêu đề chính, tên học sinh, con số KPI & học phí |
| `--ink-600` | `#475467` | Nội dung phụ, nhận xét, nhãn cột |
| `--ink-500` | `#667085` | Chú thích, timestamp, placeholder |
| `--brand-600` | `#4F46E5` | **Màu nhấn chính duy nhất** (CTA chính, Tab active, Link) |
| `--brand-700` | `#4338CA` | Trạng thái Hover của nút chính |
| `--brand-50` | `#EEF2FF` | Nền nhẹ cho item đang chọn / tag kích hoạt |

### 2.2 Hệ màu Định danh 3 Cấp độ Cambridge YLE *(Dot-Pill Badges kiểu Untitled UI)*
> Không tô mảng màu đậm loè loẹt trên danh sách lớp — dùng **Badge nền nhẹ + chấm tròn `6px`** tinh tế, nhận diện tức thì mà vẫn giữ giao diện siêu gọn:

| Cấp độ YLE | Dot Color | Badge Background | Text & Border |
| :--- | :---: | :---: | :--- |
| **Pre A1 Starters** | `#10B981` | `#ECFDF5` | Text `#065F46` · Border `#A7F3D0` |
| **A1 Movers** | `#0EA5E9` | `#F0F9FF` | Text `#075985` · Border `#BAE6FD` |
| **A2 Flyers** | `#7C3AED` | `#F5F3FF` | Text `#5B21B6` · Border `#DDD6FE` |

### 2.3 Trạng thái Điểm danh & Đèn tín hiệu Dashboard Xanh–Đỏ *(Untitled UI Semantic)*
| Trạng thái | Primary | Soft Fill | Text | Ứng dụng |
| :--- | :---: | :---: | :---: | :--- |
| **Success (Xanh)** | `#12B76A` | `#ECFDF3` | `#027A48` | Có mặt · Đã đóng học phí · KPI đạt chuẩn Xanh |
| **Warning (Vàng cam)** | `#F79009` | `#FFFAEB` | `#B54708` | Nghỉ có phép · Chờ xếp học bù · Sắp hết gói buổi |
| **Error (Đỏ)** | `#F04438` | `#FEF3F2` | `#B42318` | Nghỉ không phép · Quá hạn > 10 ngày · **Cảnh báo Đỏ Dashboard** |
| **Info (Xanh ngọc)** | `#0E9384` | `#F0FDF9` | `#107569` | Học bù · Bảo lưu · Trạng thái Backup xanh |

### 2.4 Bề mặt Học sinh 6–11 tuổi *(Duolingo Playful Minimalism Palette)*
| Token | Màu mặt nút | Màu viền đáy 3D (Lip) | Nền Soft | Ứng dụng |
| :--- | :---: | :---: | :---: | :--- |
| `--duo-green` *(Feather)* | `#58CC02` | `#58A700` | `#D7FFB8` | Nút "Kiểm tra / Tiếp tục", đáp án Đúng, thanh tiến độ |
| `--duo-blue` *(Macaw)* | `#1CB0F6` | `#1899D6` | `#DDF4FF` | Nút Loa phát âm, thẻ đang chọn, chế độ nghe chậm |
| `--duo-gold` *(Bee)* | `#FFC800` | `#E5A400` | `#FFF6D6` | **Khiên Cambridge (1–15)**, Sao thưởng, Huy hiệu |
| `--duo-orange` *(Fox)* | `#FF9600` | `#CC7800` | `#FFF0D6` | Chuỗi ngày học (Streak), gợi ý "Thử lại nhé!" *(không báo đỏ gắt cho trẻ)* |
| `--duo-ink` *(Eel)* | `#3C3C3C` | — | — | Chữ chính trên Cổng Học sinh (dịu mắt hơn đen tuyền) |
| `--duo-border` *(Swan)* | `#E5E5E5` | `#CECECE` | `#F7F7F7` | Viền cấu trúc `2px` của thẻ đáp án & bàn phím PIN |

---

## 3. Hệ thống Typography *(2 Font Hiện đại · Chuẩn Tiếng Việt Bản địa)*

| Vai trò | Google Font | Weight chuẩn | Tracking & Line-height | Phạm vi áp dụng |
| :--- | :--- | :---: | :---: | :--- |
| **Primary UI & Body** | **`Plus Jakarta Sans`** | `400 · 500 · 600 · 700` | Heading: `-0.02em` / `1.25`<br>Body: `0em` / `1.6` | Toàn bộ màn hình **Giáo viên**, **Dashboard**, **Phiếu Phụ huynh**, hướng dẫn & bảng học phí (`tabular-nums`). |
| **Kid Display & Flashcard** | **`Baloo 2`** | `600 · 700` | `-0.01em` / `1.2` | **Chỉ dùng** ở Cổng Học sinh (tiêu đề ngắn ≤ 8 từ, nút bấm 3D lớn, chữ từ vựng trên Flashcard trình chiếu). Hỗ trợ tiếng Việt gốc từ Ek Type. |
| **Monospace / IPA** | **`JetBrains Mono`** | `500 · 600` | `0em` / `1.4` | Phiên âm IPA (`/ˈel.ɪ.fənt/`), nội dung chuyển khoản VietQR, mã lớp. |

> [!IMPORTANT]
> **3 Luật sắt về Typography (Giữ giao diện luôn sang):**
> 1. **Tuyệt đối không dùng weight `800`/`900`** cho văn bản tiếng Việt — tối đa là `700` (Bold) cho tiêu đề/số lớn và `600` (Semibold) cho nút/tên học sinh.
> 2. **Không trộn `Baloo 2` vào giao diện Giáo viên & Phụ huynh** — giữ trọn sự sắc nét của `Plus Jakarta Sans` ở màn hình quản trị & báo cáo.
> 3. **Dùng `tabular-nums`** cho 100% số tiền học phí, tỷ lệ chuyên cần, số buổi và đồng hồ đếm giờ.

---

## 4. Đặc tả Component Cốt lõi theo 2 Ngôn ngữ Thị giác

### A. Nhóm Component Untitled UI *(Giáo viên & Phụ huynh)*
1. **1-Tap Attendance Table/List (GV):**
   - Thẻ trắng viền `1px #EAECF0`, chia dòng gọn bằng `divide-y divide-[#EAECF0]`.
   - Mỗi dòng gồm: Avatar chữ viết tắt hoặc vector nhỏ + Tên học sinh (`14px semibold`) + **Segmented/Cycle Status Pill** (`Có mặt` · `Nghỉ phép` · `Nghỉ KP` · `Học bù`) + nút `+⭐` tối giản.
   - Bấm mở rộng dòng → hiện cụm **Tag nhận xét nhanh** (dạng outline pill chọn nhiều, khi active đổi sang `#EEF2FF` / `#4F46E5`).
2. **Traffic-Light KPI Cards (Dashboard 8 Chỉ số):**
   - Thẻ trắng sạch, không đổ màu nền toàn thẻ; chỉ dùng **Badge trạng thái góc phải** (`Đạt chuẩn` xanh hoặc `Cần xử lý` đỏ) + con số lớn `28px bold tabular-nums` + đường thanh tiến độ mỏng `4px`.
   - Khối **"Việc cần chú ý hôm nay"** hiển thị dạng danh sách hành động rõ ràng có nút 1 chạm (`Copy tin hỏi thăm Zalo`, `Xem công nợ`).
3. **Parent Trust Report Card & 15-Shield Meter (Phụ huynh trên Zalo):**
   - Nền `#F9FAFB`, các khối thông tin nằm trong thẻ `#FFFFFF` viền `1px #EAECF0`, khoảng trắng rộng rãi đọc lướt 5 giây là hiểu.
   - **Thước đo 15 Khiên Cambridge:** 3 dòng kỹ năng (*Listening · Reading & Writing · Speaking*), mỗi dòng 5 **icon Khiên SVG sắc nét** (Khiên vàng `#FFC800` viền `#E5A400` khi đạt; viền xám mảnh `#D0D5DD` khi chưa đạt) + tổng `13 / 15 Khiên`.
   - **Khối Học phí VietQR:** Bảng kê tối giản 3 dòng thẳng số `tabular-nums`, khung QR trắng sạch, nút Copy nội dung CK & nút xác nhận chuyển khoản.

### B. Nhóm Component Duolingo Playful Minimalism *(Học sinh 6–11t & Lớp học)*
1. **Tactile 3D Button & Answer Tile:**
   - Nút chính xanh lá: `bg-[#58CC02] text-white border-b-4 border-[#58A700] rounded-2xl active:translate-y-[3px] active:border-b-0`.
   - Thẻ đáp án Mini-game: Nền trắng `#FFFFFF`, viền `2px #E5E5E5`, bóng đáy cứng `0 4px 0 #E5E5E5`, chứa **minh họa vector SVG sắc nét** + tên tiếng Anh rõ ràng; khi chọn đúng chuyển viền `#58CC02` + nền `#D7FFB8`; khi chọn chưa đúng chuyển viền `#FF9600` + lắc nhẹ + lời động viên *"Thử lại nhé!"*.
2. **Duolingo-style Top Progress Bar:**
   - Thanh bo tròn dày `14px` màu `#E5E5E5`, phần đạt được màu `#58CC02` có vệt sáng bóng nhẹ (*gloss highlight*) bên trên tạo cảm giác sống động đặc trưng Duolingo.
3. **Avatar & 4-Digit PIN Pad:**
   - Bàn phím số `3×4` nền trắng, viền `2px #E5E5E5`, bóng đáy `0 3px 0 #E5E5E5`, kích thước nút `56px`, cảm giác bấm nảy rõ rệt trên iPad/điện thoại.

---

## 5. Cấu hình Tailwind CSS v4 & `shadcn/ui` Tokens (`globals.css`)

```css
@import "tailwindcss";

@theme {
  /* === Untitled UI Neutrals (Teacher & Parent Surface) === */
  --color-page: #f9fafb;
  --color-card: #ffffff;
  --color-muted-bg: #f2f4f7;
  --color-border-subtle: #eaecf0;
  --color-border-strong: #d0d5dd;

  --color-ink-900: #101828;
  --color-ink-600: #475467;
  --color-ink-500: #667085;

  /* === Primary Brand (Restrained Indigo) === */
  --color-brand-50: #eef2ff;
  --color-brand-100: #e0e7ff;
  --color-brand-600: #4f46e5;
  --color-brand-700: #4338ca;

  /* === Cambridge YLE Level Accents === */
  --color-starters: #10b981;
  --color-movers: #0ea5e9;
  --color-flyers: #7c3aed;

  /* === Untitled UI Semantic Status === */
  --color-success-50: #ecfdf3;
  --color-success-500: #12b76a;
  --color-success-700: #027a48;

  --color-warning-50: #fffaeb;
  --color-warning-500: #f79009;
  --color-warning-700: #b54708;

  --color-error-50: #fef3f2;
  --color-error-500: #f04438;
  --color-error-700: #b42318;

  /* === Duolingo Playful Minimalism Tokens (Kid Surface) === */
  --color-duo-green: #58cc02;
  --color-duo-green-lip: #58a700;
  --color-duo-green-soft: #d7ffb8;
  --color-duo-blue: #1cb0f6;
  --color-duo-blue-lip: #1899d6;
  --color-duo-blue-soft: #ddf4ff;
  --color-duo-gold: #ffc800;
  --color-duo-gold-lip: #e5a400;
  --color-duo-gold-soft: #fff6d6;
  --color-duo-orange: #ff9600;
  --color-duo-orange-lip: #cc7800;
  --color-duo-swan: #e5e5e5;
  --color-duo-eel: #3c3c3c;

  /* === Typography === */
  --font-sans: var(--font-plus-jakarta), "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;
  --font-kid: var(--font-baloo2), "Baloo 2", "Plus Jakarta Sans", sans-serif;
  --font-mono: var(--font-jetbrains-mono), "JetBrains Mono", ui-monospace, monospace;

  /* === Shadows === */
  --shadow-xs: 0 1px 2px 0 rgba(16, 24, 40, 0.05);
  --shadow-sm: 0 1px 3px 0 rgba(16, 24, 40, 0.1), 0 1px 2px -1px rgba(16, 24, 40, 0.06);
}
```

---

## 6. Trải nghiệm Trực quan (2 Phiên bản Preview)

1. **Xem trực tiếp ngay trong Antigravity:** [04_design_system_preview.html](file:///C:/Users/LENOVO/.gemini/antigravity/brain/6d066a87-2bd8-4c13-8541-fcd5d1b908f6/04_design_system_preview.html) *(sử dụng 100% icon vector Lucide & minh họa SVG đồng bộ, không dùng emoji)*.
2. **Mở trên Chrome/Edge với Font gốc Google Fonts (`Plus Jakarta Sans` + `Baloo 2` + `JetBrains Mono`):** [design-system-preview.html](file:///c:/Users/LENOVO/Desktop/English%20Web%20App/design-system-preview.html) *(click đúp file này trong thư mục dự án để xem đúng 100% font chữ thật ngoài trình duyệt!)*.
