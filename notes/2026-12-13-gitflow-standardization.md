# 13/12/2026 — Chuẩn hóa quy trình GitFlow cho repository

## Quyết định

Áp dụng **GitFlow chuẩn** cho repo `yle-classroom-webapp`:

- Nhánh dài hạn: `main` (production, luôn gắn tag SemVer `vX.Y.Z`) và `develop` (tích hợp).
- Nhánh ngắn hạn: `feature/*`, `fix/*`, `docs/*`, `chore/*` (tách từ và PR về `develop`), `release/vX.Y.Z` (tách từ `develop`, merge về `main` + `develop`), `hotfix/*` (tách từ `main`, merge về `main` + `develop`).
- Bổ sung [CONTRIBUTING.md](../CONTRIBUTING.md), mở rộng [README.md](../README.md), cập nhật [AGENTS.md](../AGENTS.md) (cấm commit trực tiếp lên `main`/`develop`), thêm CI workflow [ci.yml](../.github/workflows/ci.yml) và mẫu PR [pull_request_template.md](../.github/pull_request_template.md).

## Mốc và tách các thay đổi dở dang ngày 13/12/2026

1. Gắn tag `v1.0.0` tại commit nền trước GitFlow (`be41ab7`).
2. Tách phần cô lập thư mục `.next-dev` theo cổng sang `fix/dev-port-isolation` và merge vào `develop`.
3. Tách phần cập nhật `docs/deployment.md`, `public/llms.txt`, ghi chú hosting, chuẩn hóa GitFlow/CI/README vào `chore/gitflow-and-docs` và merge vào `develop`.
4. Cắt `release/v1.0.1` từ `develop`, kiểm tra đầy đủ `lint`, `typecheck`, `test`, `build`, merge vào `main` (tag `v1.0.1`) và đồng bộ về `develop`.
5. Tách toàn bộ module **Lịch học tuần** (mã nguồn, test, tài liệu đối chiếu và `plans/261213-2204-lich-hoc-tuan/`) sang nhánh `feature/weekly-schedule` mở Draft PR về `develop` để hoàn tất nghiệm thu A01–A15 trước khi merge.

## Tách tooling cục bộ khỏi repo công khai

- Thư mục `.claude/` (ClaudeKit Engineer local), `.repomixignore`, `release-manifest.json`, `.mcp.json` và `plans/templates/` được giữ lại trên máy local nhưng **loại khỏi Git công khai** qua `.gitignore`, `eslint.config.mjs` và `tsconfig.json` để tránh đưa tệp agent/cấu hình cục bộ lên repo công khai và tránh lỗi `tsc` từ script mẫu trong `.claude/skills/`.

## Nhắc nhở cấu hình trên GitHub

- Bật **Branch protection rules** cho `main` và `develop`: chặn push trực tiếp và force push, yêu cầu Pull Request và status check `verify` từ workflow `CI`.
