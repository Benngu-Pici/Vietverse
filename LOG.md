# LOG — Nhật Ký Tiến Độ Mở Rộng Quần Đảo Bến Vạn Sắc (V2)

> Mỗi agent sau khi hoàn thành **1 task** trong `TASKS.md` và vượt qua `npm --prefix frontend run build` sẽ ghi tóm tắt kết quả vào cuối file này.

---

## 2026-12-01 · Khởi tạo bộ tài liệu lập kế hoạch V2
- **Trạng thái:** Chưa viết code game V2 (nền tảng V1 GĐ1–4 đã build & deploy sạch tại nhánh `demo-react`, commit `611cc69`).
- **Tài liệu đã chốt:**
  - `OPEN_WORLD_PLAN.md`: Đã thống nhất điều kiện mở khóa Đảo Sương Mù (*Hải Đăng Đông + 4 Mảnh Ấn*), bảng ánh xạ 7 Mảnh Ấn ↔ `the1–the7`, chế độ `?debug` & ngân sách cứng `< 90 draw calls`.
  - `TASKS.md`: 15 task nguyên tử (`T01`–`T15`) theo đúng thứ tự: `?debug` & NPC Registry + 12 ô neo → Địa hình V2 + Minimap → Kho báu + Radar + Đố môi trường → Câu cá / Đua thuyền / Sạp phụ kiện → 7 Mảnh Ấn + Đảo Sương Mù + Hộ Chiếu + Lễ Hội.
  - `AGENTS.md`: Quy chuẩn build/dev, cây thư mục `frontend/src/game/`, quy tắc mỗi phiên 1 task, không cài gói thừa, không xóa file, ghi `LOG.md`.
- **Bước tiếp theo:** Bắt đầu thực hiện **`T01`** trong `TASKS.md`.

---

## 2026-12-01 12:16 · T01 — Chế độ `?debug` & dịch chuyển nhanh `?debug&tp=`
- **Tóm tắt:** Tạo bảng đo hiệu năng nổi theo phong cách Sơn Mài & Giấy Dó hiển thị FPS tức thời/trung bình, `gl.info.render.calls`, số tam giác, tọa độ `(x, y, z)`, tên vùng hiện tại, cảnh báo đỏ khi vượt ngưỡng và 5 nút dịch chuyển nhanh (`lang`, `doi-truc`, `hai-dang`, `cho-noi`, `dao-suong-mu`). Tự động dịch chuyển ngay khi mở `/game3d?debug&tp=<ten-vung>`, bỏ qua hoàn toàn khi không bật `?debug`. Cập nhật quy tắc ngân sách draw call trong `AGENTS.md` (baseline V1 118 draw calls tại Cầu tre, V2 `< 90`).
- **File chính:**
  - `frontend/src/game/ui/DebugOverlay.jsx` (tạo mới)
  - `frontend/src/game/GameRoute.jsx` (nối `?debug`, `?debug&tp=` và `DebugOverlay`)
  - `frontend/src/game/world/Voyage.jsx` (thu thập số đo mỗi 0.25s khi bật `?debug`, xử lý dịch chuyển tức thời & memoize vị trí khởi tạo nhân vật/Rồng Hồng)
  - `AGENTS.md`, `TASKS.md`, `LOG.md`
- **Build & Số đo:**
  - `npm --prefix frontend run build`: **PASS** (`0` lỗi, `711 modules transformed`).
  - Đo thực tế trên `/game3d?debug` tại **Cầu tre** (`lang`, baseline V1): **118 draw calls · 181 FPS · 57,2k tam giác**.
- **Ghi chú cho task tiếp theo (`T02`):** Tạo `npcAnchors.js` (12 ô neo NPC) và `npcRegistry.js` (chuẩn hóa 3 NPC gốc + đọc thêm từ RTDB `harborNpcs/`). Giữ nguyên baseline V1 không vượt 118 draw calls tại Cầu tre.

---

## 2026-12-01 13:18 · T02 — `cardCatalog.js`, `npcAnchors.js` (12 ô neo) & `npcRegistry.js`
- **Tóm tắt:** Tạo bộ danh mục thẻ bài tối thiểu `cardCatalog.js` (`the1`–`the7`, dùng `cardId` trong phần thưởng thay vì đường dẫn cứng), định nghĩa đủ 12 ô neo NPC chuẩn hóa (`npcAnchors.js`) với tọa độ V1 an toàn (giữ nguyên vị trí 3 NPC gốc) kèm tọa độ V2 dự phòng cho T05 (mọi cặp ô neo cách nhau `>= 3m`), và xây `npcRegistry.js` chuẩn hóa schema 3 NPC mặc định (`An Nhiên`, `Hải An`, `Minh Khang`) cùng cơ chế đọc/gộp RTDB `harborNpcs/` có fallback sạch khi rỗng/offline.
- **File chính:**
  - `frontend/src/game/content/cardCatalog.js` (tạo mới — tối thiểu 7 lá `the1`–`the7`)
  - `frontend/src/game/content/npcAnchors.js` (tạo mới — 12 ô neo V1/V2)
  - `frontend/src/game/content/npcRegistry.js` (tạo mới — schema NPC + RTDB `harborNpcs/`)
  - `scripts/verify-t02-registry.mjs` (tạo mới — kiểm tra tự động 12 ô neo, khoảng cách `>= 3m`, tính hợp lệ `anchorId` & `cardId`)
- **Build & Kiểm thử:**
  - `npm --prefix frontend run build`: **PASS** (`0` lỗi, `711 modules transformed`).
  - `node scripts/verify-t02-registry.mjs`: **PASS** (`12 anchors`, mọi cặp `>= 3m`, `7 cards`, `3 public NPCs`).
  - Draw call V1 tại Cầu tre: chưa thay đổi cảnh 3D (giữ nguyên baseline **118 draw calls**).
- **Ghi chú cho task tiếp theo (`T03`):** Xây `NpcManager.jsx` sinh NPC từ `npcRegistry.js` + `npcAnchors.js`, giữ nguyên tương tác GĐ4 của 3 NPC gốc, thêm 1 NPC thử có cờ `debugOnly: true` chỉ hiện khi bật `?debug`.
