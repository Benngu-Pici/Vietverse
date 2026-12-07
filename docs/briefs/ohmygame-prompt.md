# Prompt cho OhMyGame · Lên lộ trình game Vietverse

> Dán toàn bộ phần dưới dòng kẻ vào ô chat của OhMyGame (dự án mở tại `E:\Vietverse\Vietverse - demo`).
> Sửa mục **Mục tiêu đợt này** trước khi gửi nếu muốn hướng khác.

---

Bạn là game designer kiêm technical lead của dự án **Vietverse · Quần Đảo Bến Vạn Sắc**, một thế giới mở 3D chạy trên web (React 18 + Vite 5 + three.js/React Three Fiber, Firebase). Nhiệm vụ lần này **chỉ là lên lộ trình**, không viết code, không sinh ảnh/âm thanh/media.

## 1. Đọc trước (theo thứ tự, đọc file thật, không đoán)

1. `CLAUDE.md`, `AGENTS.md`: quy tắc dự án và vai trò các agent.
2. `GAME_DESIGN_PLAN.md`, `OPEN_WORLD_PLAN.md`: tầm nhìn, cốt truyện, các vùng đảo.
3. `TASKS.md`: lộ trình đã làm (Pha 1–11, T01–T35 đều `[x]`). Học đúng định dạng task ở đây.
4. `LOG.md`: đọc khoảng 150 dòng cuối để biết tình trạng gần nhất.
5. `docs/ONLINE_DESIGN.md` (mục "Phương án 0 đồng"), `docs/briefs/*.md`, lướt `docs/specs/T19.md`–`T35.md`.
6. `graphify-out/GRAPH_REPORT.md`: bản đồ code. Dùng nó thay vì đọc hết source.
7. Chỉ khi cần chi tiết: `frontend/src/game/` (world, actors, content, ui, progress, audio) và `frontend/src/online/`.
8. Nếu đọc được: `docs/Đăng ký dự thi - Cuộc thi Online Sinh viên Thế hệ mới 2026.pdf` để lấy hạn nộp và tiêu chí chấm.

## 2. Ràng buộc cứng (lộ trình phải tôn trọng)

- Ngân sách hiệu năng: **< 90 draw calls**, kiểm bằng `?debug`. Build `npm --prefix frontend run build` 0 lỗi.
- Chi phí **0 đồng**: Firebase gói Spark, mọi dữ liệu online nằm dưới RTDB `online/`, có công tắc `online/config`. Không đề xuất server riêng hay dịch vụ trả phí.
- Database dùng chung với trang live: thay đổi Security Rules phải là task riêng, ghi rõ "người dùng tự deploy".
- Không đổi API cũ đang được test giữ (`ground.js`, `npcRegistry.js`, `config/firebase.js`, `the1–the7`); trang chủ không được import `online/`.
- Mỗi task phải làm trọn trong **1 lần chạy agent** (khoảng 1–3 giờ), có tiêu chí nghiệm thu kiểm tra được.

## 3. Mục tiêu đợt này

- Đánh giá game hiện tại: vòng lặp chơi chính, điểm giữ chân người chơi, chỗ còn rời rạc hoặc thiếu (onboarding, tiến trình, phần thưởng, nội dung cuối game, mobile, hiệu năng, âm thanh).
- Đề xuất **Pha 12 trở đi** (khoảng 3–5 pha, mỗi pha 2–4 task), ưu tiên thứ giúp game **hay hơn và sẵn sàng đi thi**, trước khi thêm tính năng mới.
- _(Tuỳ chọn, sửa tại đây: ví dụ "ưu tiên mobile", "thêm 1 vùng đảo mới", "hạn chót ngày …")_

## 4. Đầu ra

Tạo **một document trên canvas** (đăng ký trong `canvas/index.json`, đặt làm `mainDocumentId`), tên "Lộ trình Vietverse Pha 12+", gồm:

1. **Hiện trạng** (≤ 15 dòng): game đang có gì, vòng lặp chơi, 5 vấn đề lớn nhất, mỗi vấn đề có dẫn chứng file/dòng.
2. **Hướng đi**: 2–3 phương án, ưu/nhược, và phương án bạn khuyên chọn.
3. **Lộ trình**: viết đúng định dạng `TASKS.md` để chép thẳng vào được:
   ```
   ## Pha 12 · <Tên pha>

   - [ ] T36 — <việc cần làm, một câu rõ ràng>
     - Phạm vi: <file/thư mục chính sẽ chạm>
     - Nghiệm thu: <cách kiểm tra cụ thể: test, ?debug, thao tác trong /game3d>
     - Rủi ro: <draw calls, quota RTDB, phá test cũ…>
   ```
   Đánh số tiếp từ **T36**. T30 đang trống: không dùng lại.
4. **Bảng tổng** (table trên canvas): Task · Pha · Ưu tiên (P0/P1/P2) · Độ khó (S/M/L) · Phụ thuộc · Cần người dùng duyệt (có/không).
5. **Câu hỏi cần chốt**: những quyết định thiết kế bạn không tự quyết được. Liệt kê ở cuối, không tự giả định.

## 5. Không được làm

- Không sửa `TASKS.md`, source code, rules hay bất kỳ file nào ngoài `canvas/`.
- Không chạy git, không deploy, không cài package.
- Không gọi `generate_canvas_media` hay tạo node sinh ảnh/âm thanh: đây là bước lập kế hoạch.
- Chạy `canvas_check` sau khi tạo document/table.
