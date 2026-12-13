## Loại thay đổi

- [ ] `feature/*` — Tính năng mới (nhắm về `develop`)
- [ ] `fix/*` — Sửa lỗi (nhắm về `develop`)
- [ ] `docs/*` / `chore/*` — Tài liệu, cấu hình, bảo trì (nhắm về `develop`)
- [ ] `release/*` — Đợt phát hành mới (nhắm về `main` / đồng bộ về `develop`)
- [ ] `hotfix/*` — Sửa lỗi khẩn trên production (nhắm về `main` & `develop`)

## Tóm tắt

- Mô tả ngắn gọn thay đổi và phạm vi ảnh hưởng:
- Tài liệu / kế hoạch / ghi chú liên quan (`plans/...`, `notes/...`):

## Kiểm tra trước khi merge

- [ ] `npm run lint` đạt
- [ ] `npm run typecheck` đạt
- [ ] `npm test` đạt
- [ ] `npm run build` đạt
- [ ] Đã kiểm tra giao diện theo `docs/design-guidelines.md` (nếu có sửa UI)
- [ ] Đã cập nhật `docs/` hoặc `notes/` cho các quyết định / lưu ý vận hành mới
