---
title: Soạn giáo án và phiếu A4
description: >-
  Xây kho giáo án cho Cambridge YLE và Global Success, hỗ trợ soạn câu hỏi, in
  phiếu A4 và tìm lại theo buổi dạy.
status: in-progress
priority: P2
branch: main
tags:
  - feature
  - frontend
  - api
  - database
blockedBy: []
blocks: []
created: '2026-12-12T06:51:34.930Z'
createdBy: 'ck:plan'
source: skill
---

# Soạn giáo án và phiếu A4

## Tổng quan

Giáo viên tạo, sửa và nhân bản giáo án trong một kho chung. Cô có thể dán dàn ý cũ hoặc tự soạn, dùng AI để nhận câu hỏi có đáp án rồi sửa trước khi đưa vào phiếu. Một bài lưu được mở dưới ba chế độ gồm giáo án, phiếu học sinh A4 và đáp án giáo viên.

Cambridge YLE dùng cấp độ Starters, Movers hoặc Flyers và có thể gắn Unit sẵn có. Global Success dùng khối 1–5 và Unit hoặc tên bài do giáo viên nhập. Mỗi bài có thể là bài mẫu hoặc gắn lớp và ngày dạy dự kiến. Khối trong sách là trường riêng với lớp trên hệ thống.

[Thiết kế đã duyệt và nguồn chương trình](../reports/261212-1349-brainstorm-soan-giao-an.md)

## Phases

| Phase | Name | Status |
|-------|------|--------|
| 1 | [Kho giáo án](./phase-01-kho-gi-o-n.md) | Completed |
| 2 | [Soạn phiếu và hỗ trợ AI](./phase-02-so-n-phi-u-v-h-tr-ai.md) | In Progress |
| 3 | [Kiểm chứng và sao lưu](./phase-03-ki-m-ch-ng-v-sao-l-u.md) | In Progress |

## Điều kiện triển khai

- Làm theo thứ tự 1, 2, 3. Dùng Next.js, TypeScript, Zod, Vitest và SQLite trên Node.js theo đường chạy hiện tại.
- Kho giáo án dùng `classId` đã có. Kế hoạch [Quản lý lớp học](../261212-f11-class-management/plan.md) có thể thực hiện độc lập. Nếu cả hai thay đổi `connection.ts` hoặc `repository.ts`, rà lại schema và chạy toàn bộ kiểm thử khi hợp nhất.
- Dùng một dàn ý đại diện cho mỗi chương trình để thử AI, chọn nhà cung cấp, model và hạn mức trước khi bật tính năng trên bản dùng thật. Luồng soạn thủ công là điểm kiểm chứng chạy được ngay.
- Chuẩn bị nơi chạy có ổ lưu bền vững, nơi nhận bản sao SQLite ngoài máy chạy ứng dụng và thiết bị in của giáo viên trước buổi thử thật.

## Nghiệm thu

- Tạo và mở lại bài của cả hai chương trình, tìm bằng tên hoặc chủ đề và bộ lọc kết hợp, mở đúng bài từ **Hôm nay**, nhân bản và sửa độc lập.
- Từ dàn ý có thể soạn ba dạng câu đã duyệt. Sau khi chỉnh và đổi thứ tự, phiếu A4 và đáp án giữ cùng thứ tự. Phiếu học sinh chỉ có nội dung dành cho học sinh.
- Giáo viên in thử hai phiếu thật và tự tìm lại một bài trong buổi tiếp theo. Bản sao ngoài máy khôi phục được giáo án, phiếu và đáp án trên môi trường kiểm tra riêng.
