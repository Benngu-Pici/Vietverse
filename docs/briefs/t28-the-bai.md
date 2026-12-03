# Brief · T28 Thẻ bài phần 2 (chốt 2026-12-03, người dùng giao Claude quyết định)

## 7 Mảnh Ấn → lá trong bộ mới (`DECK_CARDS`)
Giữ nguyên id `the1`…`the7`, thứ tự và tên Mảnh Ấn trong tiến trình người chơi (`players/{uid}`); chỉ đổi **ảnh và lá liên kết**. Cấu hình bằng dữ liệu: thêm trường `seal: 1..7` cho lá tương ứng (hoặc bảng ánh xạ `SEAL_CARDS` trong `cardCatalog.js`), không viết cứng trong component.

| Mảnh Ấn | Tên cũ | Lá mới (`id`) | Ghi chú |
|---|---|---|---|
| 1 | Trống đồng Đông Sơn | `phep-do-trongdong` (Trống Đồng) | lá phép, không có lá thường cùng chủ đề |
| 2 | Áo dài & Nón lá | `xanhduong-1` (Nón lá) | |
| 3 | Văn Miếu Quốc Tử Giám | **giữ ảnh cũ** `/assets/images/the3.png` | bộ mới không có Văn Miếu; `seal: 3` không gắn lá nào |
| 4 | Nghệ thuật Hát Bội | `do-5` (Hát bội) | |
| 5 | Múa rối nước | `dacbiet-muaroinuoc` (Múa Rối Nước) | lá đặc biệt |
| 6 | Chùa Một Cột | `vang-3` (Chùa Một Cột) | |
| 7 | Phố cổ Hội An | `xanhduong-3` (Phố cổ Hội An) | |

Tên hiển thị của Mảnh Ấn giữ như cũ (vd "Áo dài & Nón lá"); ảnh lấy từ lá mới (`image`/`thumb`).

## Các câu hỏi còn lại trong T28 — chốt cho phạm vi T28
- **Tác dụng lá phép/đặc biệt:** NGOÀI phạm vi T28 (T28 chỉ thay ảnh). Hiển thị `description` có sẵn trong `DECK_CARDS`, không thêm luật chơi.
- **Số lượng mỗi lá:** mỗi `id` = 1 lá trong dữ liệu (58 lá: 40 thường, 16 phép, 2 đặc biệt). Không nhân bản.

## Phạm vi (giữ như dòng T28 trong TASKS.md)
Thay ảnh bài cũ ở `HomePage`, `ExplorePage`, 3 NPC cũ, thẻ PNG chia sẻ và liên kết `/ar` bằng `DECK_CARDS` (`getDeckCard`), dùng `thumb` cho lưới/thu nhỏ, `image` khi phóng to; ảnh lazy; chunk trang chủ tăng ≤ 20%. Không đổi API `the1`–`the7` (test `baseline-regression` phải vẫn xanh); `getCardImage('the3')` vẫn trả ảnh cũ.
