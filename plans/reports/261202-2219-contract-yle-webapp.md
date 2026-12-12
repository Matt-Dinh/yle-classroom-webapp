# Brainstorm Contract — Web App Trợ lý số Lớp Tiếng Anh Cambridge YLE

- **Date:** 2026-12-02
- **Mode:** `/ak-bootstrap --auto` (Full requested scope, no `--yagni`)
- **Workspace:** `c:\Users\LENOVO\Desktop\English Web App`
- **Source of Truth:** `KeHoach_WebApp_TiengAnh_YLE_4Bang_TuDuyHeThong.xlsx` (4 Sheets) + approved Design System **Duolingo × Untitled UI**

## 1. Intended Product Outcome
Build a complete, production-structured, locally runnable **Cambridge YLE Classroom Management & Learning Web App** ("Sunny Shield YLE") connecting 4 roles (**Giáo viên**, **Trợ giảng**, **Học sinh 6–11 tuổi**, **Phụ huynh qua Zalo**) across all 4 Strategic Pillars (TC1–TC4) and the closed-loop 6-step session workflow (B1 → B6 ↺), with Single Source of Truth persistence.

## 2. Constraints & Recorded Assumptions (`--auto`)
- **Stack:** Next.js 15 (App Router, React 19, TypeScript) + Tailwind CSS v4 + `shadcn/ui`-style accessible primitives + Lucide icons + ExcelJS + Zod + Vitest.
- **Database Strategy (Assumption):** Because no remote Supabase credentials exist in the workspace, the app ships with a **real relational SQLite persistence engine (`node:sqlite` on Node 24, stored in `data/yle-classroom.db`)** auto-seeded with realistic Cambridge YLE data on first boot so every flow works end-to-end immediately with real ACID persistence, **plus** a complete production-ready PostgreSQL + RLS migration (`supabase/migrations/0001_initial_schema.sql`) and `.env.example` for Supabase deployment.
- **Visual Direction (User Approved):** **Duolingo × Untitled UI** — crisp white/gray-50 canvas (`#FFFFFF`/`#F9FAFB`), hairline `#EAECF0` borders, restrained Indigo `#4F46E5`, Lucide SVG icons, `Plus Jakarta Sans` for Teacher & Parent surfaces; pure white canvas, `2px` `#E5E5E5` Swan borders, 3D tactile press buttons (`#58CC02`, `#1CB0F6`, `#FFC800`), custom flat-vector SVG art, and `Baloo 2` for the Kid Playground. Zero system emojis in UI chrome.
- **Audio Pronunciation & Speaking:** Web Speech API (`en-GB`) at `1.0x` and `0.7x` plus optional MP3 upload seam (pre-generated TTS adapter documented for Azure/Google TTS); real browser `MediaRecorder` API for 15–30s Speaking submissions with 60-day retention cleanup.
- **VietQR:** Pure local TypeScript EMVCo VietQR payload generator with valid CRC16-CCITT checksum + inline SVG QR rendering (zero external API dependency).
- **Existing Files Preserved:** `KeHoach_WebApp_TiengAnh_YLE_4Bang_TuDuyHeThong.xlsx` and `design-system-preview.html` remain untouched.
- **Authorization Boundary:** Local build, test, code review, and UX/AX verification only; no external Git remote creation, push, or paid cloud deployment without explicit user authorization.

## 3. Explicit Non-Goals
- Native iOS/Android App Store binaries (covered via responsive Web App + PWA manifest & Service Worker).
- Paid external AI pronunciation scoring API keys (clean adapter seam provided; manual 1-tap teacher grading works out-of-the-box).
- Automated outbound Zalo OA messaging API (replaced by 1-tap Zalo summary copy + Zero-Login `/p/[token]` link per plan).

## 4. Observable Acceptance Criteria & Definition of Done
1. **TC1 Core Operations:** Teacher logs in, manages Classes & Students (CRUD + 5-min onboarding + CSV import), performs 1-tap attendance + star awards + quick tags + 1-tap homework assignment, and views auto-calculated Monthly & Session-Pack tuition invoices with manual adjustment reasons and valid VietQR codes.
2. **TC2 Teaching Hub:** 3-level Cambridge YLE curriculum tree (Starters/Movers/Flyers), CSV vocab import, fullscreen Classroom Presenter (Flashcard flip, `1.0x`/`0.7x` audio, Star Board, Lucky Wheel, Timer, Print/PDF worksheet), and Mock Exam 15-Shield evaluator.
3. **TC3 Engagement Loop:** Student logs in at `/play/[classSlug]` via Avatar + 4-digit PIN (hashed + rate-limited), completes 4 self-grading mini-games + optional Speaking recording, earns stars/badges, and missed words feed back to Teacher's B1 & Dashboard. Parent opens `/p/[parentToken]` without login to view session notes, 15-Shield progress, VietQR tuition, and report payment.
4. **TC4 Governance & RBAC:** 8-KPI Traffic-Light Dashboard computes live Green/Red thresholds + actionable alerts; TA role is blocked (`403`) from tuition, settings, and export; 1-click multi-sheet Excel (`.xlsx`) export and database backup work; In-app 1-page guide available.
5. **Verification:** `npm test` (Vitest real DB/domain tests), `npm run typecheck`, `npm run lint`, and `npm run build` all pass with zero errors; live localhost verification confirms pages render cleanly at desktop/mobile with no console/runtime errors; `ak-code-review` and `ak-enhance-ux-ax --auto` pass.
