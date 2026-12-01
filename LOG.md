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

---

## 2026-12-01 14:36 · T03 — Xây `NpcManager.jsx` sinh NPC từ Registry & hỗ trợ NPC tùy chỉnh
- **Tóm tắt:** Tạo `NpcManager.jsx` thay thế danh sách NPC cứng trong `StoryKeepers.jsx`, sinh toàn bộ NPC từ `npcRegistry.js` + `npcAnchors.js` (bao gồm 3 NPC gốc GĐ4, NPC từ Firebase RTDB `harborNpcs/` và 1 NPC thử nghiệm `debug-minh-thu` với cờ `debugOnly: true` chỉ hiện khi bật `?debug`). Gộp geometry tĩnh theo từng nhóm hoạt ảnh (`bodyGeo`, `armRGeo`, `headGeo`) bằng `mergeGeometries` + `vertexColors` kèm `dispose()` sạch khi unmount, giảm mạnh từ **18 xuống 4 draw calls/NPC** (5 nếu cầm đèn lồng phát sáng). Cập nhật `ChallengeModal.jsx` hỗ trợ `CustomNpcModal` (`quiz` & `treasure_clue`), sửa chọn NPC gần nhất trong `Voyage.jsx` và đồng bộ `modalOpen` an toàn trong `GameRoute.jsx`.
- **File chính:**
  - `frontend/src/game/actors/NpcManager.jsx` (tạo mới — render NPC từ registry, gộp geometry + `dispose()`)
  - `frontend/src/game/actors/StoryKeepers.jsx` (gỡ danh sách NPC cứng & hàm `StoryKeeperActor` cũ, giữ lại bảng hiệu/Bàn Triện/WorldRestoration)
  - `frontend/src/game/content/npcRegistry.js` (thêm NPC thử nghiệm `debug-minh-thu` có `debugOnly: true`)
  - `frontend/src/game/ui/ChallengeModal.jsx` (thêm `CustomNpcModal` cho NPC tùy chỉnh `quiz` & `treasure_clue`)
  - `frontend/src/game/world/Voyage.jsx`, `frontend/src/game/GameRoute.jsx` (đăng ký `subscribeHarborNpcs`, truyền `npcs` vào `NpcManager`, chọn NPC gần nhất khi bấm `E`)
- **Build & Kiểm thử:**
  - `node scripts/verify-t02-registry.mjs`: **PASS** (`12 anchors`, `7 cards`, `3 public NPCs`, `4 total`).
  - `npm --prefix frontend run build`: **PASS** (`0` lỗi, `715 modules transformed`).
  - Ngân sách draw call: giảm từ `3 × 18 = 54` mesh xuống `3 × 4 = 12` mesh ở `/game3d` thường (và `17` mesh khi bật `?debug` có thêm `debug-minh-thu`), thấp hơn baseline V1 **118 draw calls** tại Cầu tre và sẵn sàng cho 12 NPC V2 `< 90 draw calls`.
- **Ghi chú cho task tiếp theo (`T04`):** Xây bộ máy địa hình 5 vùng đảo `frontend/src/game/world/terrain.js` (`140m × 140m`, giữ `ground.js` tương thích ngược), đảm bảo 12 ô neo `npcAnchors.js` hợp lệ trên V2 và chèo thuyền xuyên gầm Cầu Vòm Cao.

---

## 2026-12-01 15:00 · T04 — Bộ máy địa hình đảo 5 vùng `terrain.js` & cầu nối `ground.js`
- **Tóm tắt:** Xây bộ máy địa hình giải tích `140m × 140m` cho 5 vùng đảo (`lang`, `doi-truc` 3 tầng bậc thang đạt `4.65m`, `hai-dang`, `cho-noi` 3 cù lao + 2 cầu sàn, `dao-suong-mu` có rào sương `MIST_BARRIER`) và 2 Cầu Vòm Gỗ Cao (`south_arch`, `east_arch`, gầm cao `2.93m >= 2.05m`) cho thuyền chui qua thông suốt Đông–Tây và Bắc–Nam. Cập nhật chuẩn hóa 12 tọa độ `v2` trong `npcAnchors.js` (đất khô phẳng, cách nhau `>= 3m`, khớp `regionAt`) trong khi giữ nguyên 100% export V1 của `ground.js` và bổ sung re-export cầu nối sang `terrain.js`. Sửa bảo vệ nhỏ trong `terrain.js` (`Math.max(0, Math.sin(...))` ở `evaluateBridgeY` và lọc `rings <= maxRadius` ở `landingFor`).
- **File chính:**
  - `frontend/src/game/world/terrain.js` (tạo mới — heightfield 5 đảo, 2 Cầu Vòm Cao, `walkable`, `canRow`, `landingFor`, `regionAt`, `routeTo`)
  - `frontend/src/game/content/npcAnchors.js` (cập nhật 12 tọa độ `v2` khớp địa hình V2, giữ nguyên tọa độ V1)
  - `frontend/src/game/world/ground.js` (giữ nguyên export V1 + re-export cầu nối sang `terrain.js`)
  - `scripts/verify-t04-terrain.mjs` (tạo mới — kiểm chứng tự động 12 ô neo V2, 3 tầng Đồi Trúc, chèo thuyền gầm Cầu Vòm, rào sương & `landingFor`)
- **Build & Kiểm thử:**
  - `node scripts/verify-t02-registry.mjs`: **PASS** (`12 anchors`, `7 cards`, `3 public NPCs`, `4 total`).
  - `node scripts/verify-t04-terrain.mjs`: **PASS** (`12 V2 anchors` đều `walkable` & `>= 3m`, Đồi Trúc `T1=1.20m -> T2=2.68m -> T3=4.62m`, gầm Cầu Vòm `2.93m`, lộ trình `canRow` thông Đông→Tây, Đông→Nam, Khởi hành→Đảo Sương Mù khi mở khóa và bị chặn khi khóa).
  - `npm --prefix frontend run build`: **PASS** (`0` lỗi, `716 modules transformed`, `11.65s`).
  - Draw call V1 tại Cầu tre: chưa thay đổi cảnh 3D (không tăng draw calls so với T03 / giữ dưới baseline V1 **118 draw calls**).
- **Ghi chú cho task tiếp theo (`T05`):** Dựng lưới địa hình 5 vùng đảo `Archipelago.jsx`, Quảng Trường Trống Đồng, Cầu Vòm Gỗ Cao đọc trực tiếp từ mảng `BRIDGES` của `terrain.js`, mở rộng `Water.jsx` (`220m × 220m`) dùng `terrainHeight` và đảm bảo `< 90 draw calls` ở cả 5 điểm `?debug&tp=`.

---

## 2026-12-01 15:43 · T05 — Lưới địa hình 5 vùng đảo, Quảng Trường Trống Đồng, Cầu Vòm Gỗ Cao & Water V2
- **Tóm tắt:** Dựng lưới địa hình `140m × 140m` chia ô (`Archipelago.jsx`) tô màu đỉnh theo cao độ/độ dốc, dựng **Quảng Trường Trống Đồng Vietverse** có 7 hốc Mảnh Ấn tại `lang` và 2 **Cầu Vòm Gỗ Cao** + 2 cầu sàn gỗ đọc trực tiếp từ `BRIDGES` trong `terrain.js`. Nâng cấp `Water.jsx` (`220m × 220m`, chia ô để frustum-cull) lấy độ sâu thực từ `terrainHeight` để tạo màu ngọc & bọt ven bờ quanh cả 5 đảo. Đồng bộ `Harbor.jsx`, `LivingWorld.jsx`, `MemoryInk.jsx`, `StoryKeepers.jsx`, `NpcManager.jsx`, `Voyage.jsx`, `DebugOverlay.jsx`, `GameRoute.jsx` sang hệ tọa độ V2, gộp gỗ thuyền + dùng `InstancedMesh` cho cá koi, hoa đăng & đèn trời, giải phóng đủ geometry/material/texture khi unmount. Trong bước review đã sửa thêm: tọa độ `pointLight` ban đêm ở Cầu Vòm Nam & hiên Xưởng In V2, `boundingSphere` cho lau sậy `SwayingReeds` tránh biến mất ở rìa đảo, null guard cho `InstancedMesh` trong `LivingWorld.jsx`/`StoryKeepers.jsx`, đồng bộ `DEBUG_TELEPORT_SPOTS` với `TELEPORT_SPOTS_V2` và tên vùng khởi tạo `'Làng Bến'`.
- **File chính:**
  - `frontend/src/game/world/Archipelago.jsx` (tạo mới — địa hình 5 đảo, Quảng Trường Trống Đồng, Cầu Vòm Cao)
  - `frontend/src/game/world/Water.jsx`, `Harbor.jsx`, `LivingWorld.jsx`, `MemoryInk.jsx`, `Voyage.jsx`, `storySites.js`
  - `frontend/src/game/actors/NpcManager.jsx`, `StoryKeepers.jsx`, `GlbTravelers.jsx`
  - `frontend/src/game/ui/DebugOverlay.jsx`, `frontend/src/game/GameRoute.jsx`
- **Build & Kiểm thử:**
  - `node scripts/verify-t02-registry.mjs` & `node scripts/verify-t04-terrain.mjs`: **PASS**.
  - `npm --prefix frontend run build`: **PASS** (`0` lỗi, `716 modules transformed`, `10.57s`).
  - Kiểm thử trình duyệt bản build production (`vite preview` + Chrome headless CDP 1280×800, DPR 1, SwiftShader — `0` lỗi WebGL/console; `/game3d` thường hiện đúng `Làng Bến` và ẩn bảng debug):
    - `lang` (`0.0, 0.7, 3.5`): **64 draw calls** (`< 90`) · `91,5k` tam giác · `7 FPS` (SwiftShader)
    - `doi-truc` (`0.0, 1.2, -26.5`): **61 draw calls** (`< 90`) · `80,2k` tam giác · `3–5 FPS` (SwiftShader)
    - `hai-dang` (`35.5, 0.8, 2.0`): **64 draw calls** (`< 90`) · `96,6k` tam giác · `6 FPS` (SwiftShader)
    - `cho-noi` (`-1.5, 0.7, 30.5`): **64 draw calls** (`< 90`) · `96,5k` tam giác · `10 FPS` (SwiftShader)
    - `dao-suong-mu` (`-40.5, 1.5, 4.0`): **54 draw calls** (`< 90`) · `71,5k` tam giác · `6 FPS` (SwiftShader)
- **Deploy bản thử nghiệm:** **THÀNH CÔNG** trên kênh preview `demo-react` (`firebase hosting:channel:deploy demo-react --expires 30d`, không đụng kênh live):
  - URL preview: `https://vvss-b7a49--demo-react-g7duiaip.web.app/game3d` (hết hạn `2026-12-31`)
- **Ghi chú cho task tiếp theo (`T06`):** Trang trí kiến trúc đặc trưng 5 sinh cảnh (rừng trúc + cổng Cổ Thành + Đài Vọng Cảnh, Tháp Hải Đăng + xác thuyền + san hô, chợ nổi + rừng tràm, màn Sương Lãng Quên + cổng Miếu Cổ) bằng `mergeGeometries` + `InstancedMesh` để giữ `< 90 draw calls` (hiện còn khoảng `26–36` draw calls dự phòng ở các vùng). Lưu ý cập nhật lại `scripts/playtest-harbor.mjs` sang tọa độ V2 ở giai đoạn kiểm thử tổng (`T15`).

---

## 2026-12-01 15:54 · T07 — Minimap giấy dó mực tàu (`MinimapHud.jsx`)
- **Tóm tắt:** Thêm minimap gọn nhẹ ở góc trên phải màn hình bằng Canvas 2D (vẽ sẵn 5 đảo từ `terrainHeight`, cầu gỗ `BRIDGES`, tên 5 vùng, rào Sương Lãng Quên khi chưa mở khóa; cập nhật mượt vị trí + hướng nhân vật, thuyền nan và các điểm NPC qua `mapStateRef`, có nút thu gọn/mở rộng và tối ưu mobile).
- **File chính:**
  - `frontend/src/game/ui/MinimapHud.jsx` (tạo mới)
  - `frontend/src/game/GameRoute.jsx`, `frontend/src/game/world/Voyage.jsx`, `frontend/src/game/game.css`
- **Build & Deploy:**
  - `npm --prefix frontend run build`: **PASS** (`0` lỗi, `717 modules transformed`, `8.69s`).
  - Draw calls WebGL: không đổi (Canvas 2D thuần, giữ nguyên **54–64 draw calls < 90** ở cả 5 vùng).
  - Deploy preview `demo-react`: **THÀNH CÔNG** — `https://vvss-b7a49--demo-react-g7duiaip.web.app/game3d` (`version 9fed6fc5bbe0c119`, hết hạn `2026-12-31`).
- **Ghi chú cho task tiếp theo (`T06`):** Tiếp tục trang trí kiến trúc đặc trưng 5 sinh cảnh trong `Archipelago.jsx` & `LivingWorld.jsx` bằng batching/instancing.
