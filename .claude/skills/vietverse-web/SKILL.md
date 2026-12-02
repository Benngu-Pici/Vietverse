---
name: vietverse-web
description: Quy tắc viết code WEB cho Vietverse (React 18 + Vite 5 + Firebase 10, các trang trong frontend/src/pages, components, utils, config). Dùng khi task có `Skill: web` hoặc sửa trang/route/dữ liệu Firebase ngoài cảnh 3D. Ưu tiên đồng bộ dữ liệu đúng, SEO, truy cập và dung lượng tải trang.
---

# Vietverse · Kỹ năng Web

Tư duy web: **dữ liệu đúng và trang tải nhanh, ai cũng đọc được**. Không mang tư duy vòng lặp khung hình vào đây.

## 1. Đồng bộ dữ liệu (Firebase Auth + RTDB/Firestore)
- Ghi dữ liệu có thể bị ghi đồng thời (Xu, EXP, kho đồ, bạn bè, đội) bằng **transaction** hoặc cập nhật nguyên tử theo đường dẫn con; không đọc-rồi-ghi đè cả object.
- Mỗi `onValue`/`onSnapshot` phải được hủy khi component unmount hoặc khi `uid` đổi. Kiểm tra `uid` còn đúng trước khi `setState` từ callback bất đồng bộ (tránh dữ liệu người cũ hiện cho người mới).
- Luôn có trạng thái *đang tải / lỗi / ngoại tuyến* và giá trị mặc định khi node rỗng. Khách (chưa đăng nhập) dùng localStorage, đăng nhập thì gộp lên server một lần, không mất tiến trình.
- Tách dữ liệu công khai và riêng tư theo `docs/ONLINE_DESIGN.md`. Quy tắc bảo mật viết thành file, **không tự deploy rules**.
- Không đưa khóa bí mật vào frontend; cấu hình công khai nằm ở `config/firebase.js`.

## 2. SEO & truy cập
- Mỗi route đặt `document.title` và `meta description` riêng; có một `<h1>`, heading theo thứ bậc, thẻ ngữ nghĩa (`main`, `nav`, `section`, `button` thật cho hành động).
- Ảnh có `alt` mô tả (lá bài: tên lá); ảnh dưới màn hình đầu dùng `loading="lazy"` + `width`/`height` để không nhảy bố cục.
- Điều khiển dùng được bằng bàn phím, có focus nhìn thấy, vùng chạm ≥ 44px trên mobile, tương phản đủ trên nền giấy dó.

## 3. Hiệu năng tải trang
- Route nặng tải lười (`React.lazy`), không import dữ liệu/ảnh của game vào chunk trang chủ. Trang chủ không tăng quá 20% dung lượng sau mỗi task.
- Ảnh dùng bản WebP trong `frontend/public/assets/` (thumb cho lưới, full khi mở chi tiết). Lá bài lấy từ `DECK_CARDS` / `getDeckCard()` trong `game/content/cardCatalog.js`, không viết cứng đường dẫn.

## 4. Thẩm mỹ & cấu trúc
- Màu/font từ `frontend/src/styles/tokens.css` (Sơn Mài & Giấy Dó). CSS của trang đặt cạnh trang (`XxxPage.css`).
- Không cài thư viện mới; không xóa file cũ; giữ link và route đang có (`/explore`, `/ar`, `/profile`, `/game3d`).

## 5. Tự kiểm trước khi bàn giao
1. `node --test frontend/tests/` xanh (gồm test QA đã viết cho task).
2. `npm --prefix frontend run build` 0 lỗi; so dung lượng chunk trang chủ với trước khi sửa.
3. Tự rà: listener có hủy, ghi dữ liệu có transaction, ảnh có alt/lazy, title riêng cho route.
