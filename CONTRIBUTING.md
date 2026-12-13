# Quy trình phát triển & Đóng góp (GitFlow)

Repo **Anh Ngữ Miss Trang** áp dụng mô hình **GitFlow chuẩn** để tách biệt hoàn toàn bản ổn định (`main`), nhánh tích hợp (`develop`) và các tính năng đang phát triển hoặc đang nghiệm thu.

## 1. Cấu trúc nhánh

```text
main         ──●───────────────●──────────────────────●──  (Production + tag vX.Y.Z)
                \             / \                    /
hotfix/*         \           /   ●── hotfix ────────●
                  \         /                        \
develop      ──────●───●───●──────────────────────────●──  (Tích hợp)
                    \ /   / \                        /
feature/*            ●───●   \                      /
                              \                    /
release/*                      ●── bump & QA ─────●
```

| Nhánh | Vai trò | Tách từ | Merge về | Tuổi thọ |
| --- | --- | --- | --- | --- |
| `main` | Bản ổn định sẵn sàng chạy thật, luôn gắn tag `vX.Y.Z` | — | — | Vĩnh viễn |
| `develop` | Nhánh tích hợp các tính năng đã xong | `main` | — | Vĩnh viễn |
| `feature/<ten>` | Phát triển tính năng mới | `develop` | `develop` (PR) | Ngắn hạn |
| `fix/<ten>` | Sửa lỗi trên `develop` | `develop` | `develop` (PR) | Ngắn hạn |
| `docs/<ten>` | Cập nhật tài liệu, ghi chú | `develop` | `develop` (PR) | Ngắn hạn |
| `chore/<ten>` | Cấu hình repo, CI, tooling, nâng cấp phụ thuộc | `develop` | `develop` (PR) | Ngắn hạn |
| `release/vX.Y.Z` | Chốt phiên bản, cập nhật version, kiểm thử trước phát hành | `develop` | `main` (kèm tag) & `develop` | Ngắn hạn |
| `hotfix/<ten>` | Sửa lỗi khẩn cấp từ bản đang chạy thật | `main` | `main` (kèm tag) & `develop` | Ngắn hạn |

**Nguyên tắc bắt buộc:** Không commit hoặc push trực tiếp vào `main` và `develop`. Mọi thay đổi đều đi qua Pull Request và phải vượt qua CI.

## 2. Quy ước đặt tên nhánh & Commit

- **Tên nhánh:** chữ thường, ngăn cách bằng dấu gạch ngang, không dấu tiếng Việt (ví dụ: `feature/weekly-schedule`, `fix/attendance-lock`, `docs/backup-runbook`, `release/v1.1.0`, `hotfix/tuition-rounding`).
- **Commit message** theo [Conventional Commits](https://www.conventionalcommits.org/):
  - `feat(scope): ...` — tính năng mới
  - `fix(scope): ...` — sửa lỗi
  - `docs(scope): ...` — tài liệu, ghi chú trong `notes/`
  - `test(scope): ...` — bổ sung hoặc sửa kiểm thử
  - `refactor(scope): ...` — tái cấu trúc không đổi hành vi
  - `chore(scope): ...` — cấu hình, release, bảo trì
  - `ci(scope): ...` — GitHub Actions workflow

## 3. Quy trình thao tác hằng ngày

### A. Làm tính năng hoặc sửa lỗi (`feature/*`, `fix/*`, `docs/*`, `chore/*`)

```powershell
git checkout develop
git pull origin develop
git checkout -b feature/ten-tinh-nang
```

Trong quá trình làm:
- Nếu có thay đổi giao diện, tuân thủ `docs/design-guidelines.md` và token trong `src/app/design-tokens.css`.
- Nếu có quyết định kỹ thuật, lỗi đặc thù hoặc tiến độ cần lưu lại, thêm ghi chú có ngày trong `notes/`.
- Chạy đầy đủ kiểm tra local trước khi mở PR:

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

Push nhánh và mở Pull Request nhắm về `develop` (dùng **Draft PR** nếu tính năng còn đang nghiệm thu thủ công):

```powershell
git push -u origin feature/ten-tinh-nang
```

Sau khi PR được merge vào `develop`, xóa nhánh ngắn hạn cả ở local và remote.

### B. Phát hành phiên bản mới (`release/vX.Y.Z`)

1. Tách nhánh release từ `develop`:

```powershell
git checkout develop
git pull origin develop
git checkout -b release/v1.1.0
```

2. Tăng version theo SemVer (`MAJOR.MINOR.PATCH`), chạy đủ `lint`, `typecheck`, `test`, `build` và kiểm tra nghiệm thu:

```powershell
npm version 1.1.0 --no-git-tag-version
git add package.json package-lock.json
git commit -m "chore(release): prepare v1.1.0"
```

3. Hoàn tất release — merge `--no-ff` vào `main`, gắn tag, rồi merge `--no-ff` ngược lại `develop`:

```powershell
git checkout main
git pull origin main
git merge --no-ff release/v1.1.0 -m "Merge branch 'release/v1.1.0' into main"
git tag -a v1.1.0 -m "Release v1.1.0"

git checkout develop
git pull origin develop
git merge --no-ff release/v1.1.0 -m "Merge branch 'release/v1.1.0' into develop"

git branch -d release/v1.1.0
git push origin main develop
git push origin v1.1.0
```

*(Nếu bật Branch Protection chặn push trực tiếp lên `main` và `develop`, mở PR từ `release/v1.1.0` vào `main`, gắn tag sau khi merge, rồi mở PR đồng bộ `main` hoặc `release/v1.1.0` về `develop`.)*

### C. Sửa lỗi khẩn trên production (`hotfix/*`)

```powershell
git checkout main
git pull origin main
git checkout -b hotfix/mo-ta-ngan

# Sửa lỗi, bổ sung test, tăng PATCH version:
npm version patch --no-git-tag-version
git commit -m "fix(scope): ..."

# Merge vào main + gắn tag mới + merge ngược về develop
git checkout main
git merge --no-ff hotfix/mo-ta-ngan -m "Merge branch 'hotfix/mo-ta-ngan' into main"
git tag -a vX.Y.Z -m "Hotfix vX.Y.Z"

git checkout develop
git merge --no-ff hotfix/mo-ta-ngan -m "Merge branch 'hotfix/mo-ta-ngan' into develop"

git branch -d hotfix/mo-ta-ngan
git push origin main develop
git push origin vX.Y.Z
```

## 4. Khuyến nghị bảo vệ nhánh trên GitHub

Trong **Settings → Branches → Branch protection rules** (hoặc Rulesets):

1. Áp dụng cho **`main`** và **`develop`**:
   - Bật **Require a pull request before merging** (khi làm việc nhóm >= 2 người, bật thêm yêu cầu >= 1 approval).
   - Bật **Require status checks to pass before merging** và chọn check **`verify`** (từ workflow `.github/workflows/ci.yml`).
   - Bật **Require branches to be up to date before merging**.
   - Không cho phép **force push** hoặc **delete branch**.
2. Riêng với **`main`**: giữ mặc định chỉ nhận PR từ `release/*` hoặc `hotfix/*`.
