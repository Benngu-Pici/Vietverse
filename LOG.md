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

---

## 2026-12-01 16:26 · T06 — Trang trí kiến trúc & sinh cảnh 5 vùng đảo bằng Instancing/Batching
- **Tóm tắt:** Hoàn thiện kiến trúc nhận diện đặc trưng trên 5 vùng đảo bằng geometry gộp (`mergeGeometries` + màu đỉnh theo bảng màu Sơn Mài & Giấy Dó) và `InstancedMesh`: Cổng Cổ Thành Bắc + Đài Vọng Cảnh + rừng trúc đung đưa theo gió (`doi-truc`); Tháp Hải Đăng Đông + xác thuyền gỗ cổ + hai rạn san hô dưới nước (`hai-dang`); mái che hai cầu sàn gỗ + 5 ghe hàng tròng trành + rừng tràm (`cho-noi`); Cổng Miếu Cổ Rồng Lạc Hồng + màn Sương Lãng Quên shader bám theo `MIST_BARRIER` (`dao-suong-mu`). Trong bước review đã bổ sung khởi tạo ma trận tức thời trong `useLayoutEffect` cho `BambooGrove` (tránh lỗi instance tại gốc khi camera ở xa `> 95m`), null-guard cho `StaticScenery`/`MarketSkiffs` và `computeBoundingSphere()` cho `MistCurtain`.
- **File chính:**
  - `frontend/src/game/world/Archipelago.jsx` (Cổng Cổ Thành, Đài Vọng Cảnh, Tháp Hải Đăng, Xác Thuyền Cổ, mái bến Chợ Nổi, Cổng Miếu Cổ + `dispose()`)
  - `frontend/src/game/world/LivingWorld.jsx` (`BambooGrove`, `RegionalVegetation` san hô & rừng tràm, `MarketSkiffs`, `MistCurtain` + `dispose()`)
  - `TASKS.md`, `LOG.md`
- **Build & Playtest thực tế (`vite preview` + Chrome headless CDP 1280×800, DPR 1, SwiftShader — `0` lỗi console/WebGL/Audio; `/game3d` thường hiện `Làng Bến`, ẩn debug, có minimap; thoát SPA sạch):**
  - `node scripts/verify-t02-registry.mjs` & `node scripts/verify-t04-terrain.mjs`: **PASS**.
  - `npm --prefix frontend run build`: **PASS** (`0` lỗi, `717 modules transformed`, `8.66s`).
  - `lang` (`0.0, 0.7, 3.5`): **66 draw calls** (`< 90`) · `135,4k` tam giác · `4–5 FPS` (SwiftShader)
  - `doi-truc` (`0.0, 1.2, -26.5`): **63 draw calls** (`< 90`) · `129,6k` tam giác · `5 FPS` (SwiftShader)
  - `hai-dang` (`35.5, 0.8, 2.0`): **66 draw calls** (`< 90`, đêm `67`) · `109,8k` tam giác · `5–6 FPS` (SwiftShader)
  - `cho-noi` (`-1.5, 0.7, 30.5`): **68 draw calls** (`< 90`) · `115,7k` tam giác · `5–6 FPS` (SwiftShader)
  - `dao-suong-mu` (`-40.5, 1.5, 4.0`): **56 draw calls** (`< 90`) · `74,3k` tam giác · `6 FPS` (SwiftShader)
- **Deploy bản thử nghiệm:** **THÀNH CÔNG** trên kênh preview `demo-react` (`firebase hosting:channel:deploy demo-react --expires 30d`, không đụng kênh live):
  - URL preview: `https://vvss-b7a49--demo-react-g7duiaip.web.app/game3d` (`version f22028f4e285c147`, hết hạn `2026-12-31`)
- **Ghi chú cho Phần sau:** Vẫn còn dư `22–34` draw calls dưới ngưỡng `90` ở mọi vùng cho Pha 3 (kho báu 3D, câu đố môi trường). Lưu ý tiếp tục dùng `InstancedMesh` / `mergeGeometries` và cập nhật `MistCurtain` ẩn/tan theo `mistUnlocked` ở `T14`.


---

## 2026-12-01 16:44 · T07 (hoàn tất Pha 2) — Hoàn thiện Minimap giấy dó mực tàu, La bàn B-Đ-N-T & đồng bộ rào sương
- **Tóm tắt:** Hoàn thiện `MinimapHud.jsx` theo đúng bảng màu Sơn Mài & Giấy Dó (`tokens.css`): vẽ sẵn đường bờ 5 đảo và cầu từ `terrain.js`, hiển thị tên 5 vùng, chấm NPC (phân biệt chưa/đã hoàn thành), mũi tên hướng nhân vật, biểu tượng thuyền nan (vòng đồng bao quanh mũi tên khi đang chèo), rào Sương Lãng Quên khi chưa mở khóa và la bàn 4 hướng `B-Đ-N-T`. Tối ưu vòng vẽ chỉ cập nhật khi tọa độ/hướng đổi và dừng `requestAnimationFrame` khi thu gọn. Căn chỉnh bố cục `.harbor-top-hud` trên desktop, mobile dọc (`390×844`) và mobile ngang (`844×390`, nút Bản đồ cao `44px`, không che joystick/nút cảm ứng), đồng bộ `mistUnlocked` xuống cả `Voyage.jsx` và `MinimapHud.jsx`, khởi tạo đúng vị trí minimap khi mở qua `?debug&tp=`.
- **File chính:**
  - `frontend/src/game/ui/MinimapHud.jsx` (vẽ lại lớp nền + vòng thuyền khi chèo + la bàn `B-Đ-N-T` + tối ưu redraw/collapse)
  - `frontend/src/game/GameRoute.jsx` (bọc `.harbor-top-hud`, đồng bộ `mistUnlocked` & `mapSpawn` từ `?debug&tp=`)
  - `frontend/src/game/world/Voyage.jsx` (nhận prop `mistUnlocked` cho điều hướng đi bộ/chèo thuyền/cập bờ)
  - `frontend/src/game/game.css` (style la bàn, nút chạm `44px`, co giãn minimap trên màn hình ngang thấp)
  - `TASKS.md`, `LOG.md`
- **Build & Playtest thực tế (`vite preview` + Chrome headless CDP 1280×800 / mobile `390×844` & `844×390`, SwiftShader — `0` lỗi console/WebGL/Audio):**
  - `node scripts/verify-t02-registry.mjs` & `node scripts/verify-t04-terrain.mjs`: **PASS**.
  - `npm --prefix frontend run build`: **PASS** (`0` lỗi, `717 modules transformed`, `9.89s`).
  - `/game3d` thường: hiện `Làng Bến`, ẩn bảng debug, minimap hiển thị rào Sương Lãng Quên & la bàn `B-T-Đ-N`, đóng/mở bằng chuột & bàn phím (`Enter`/`Space`), tự vẽ lại khi di chuyển, thoát/vào lại SPA còn `0`/`1` WebGL context & `0` AudioContext rò rỉ.
  - Đo 5 vùng `?debug&tp=` (so sánh minimap mở vs thu gọn đều bằng nhau & `< 90 draw calls`):
    - `lang` (`0.0, 0.7, 3.5`): **66/90 draw calls** (mở `66` / gọn `66`) · `135,4k` tam giác · `8 FPS` (TB `5`, SwiftShader)
    - `doi-truc` (`0.0, 1.2, -26.5`): **63/90 draw calls** (mở `63` / gọn `63`) · `129,6k` tam giác · `7 FPS` (TB `4`, SwiftShader)
    - `hai-dang` (`35.5, 0.8, 2.0`): **66/90 draw calls** (mở `66` / gọn `66`) · `109,8k` tam giác · `8 FPS` (TB `4`, SwiftShader)
    - `cho-noi` (`-1.5, 0.7, 30.5`): **68/90 draw calls** (mở `68` / gọn `68`) · `115,7k` tam giác · `2–4 FPS` (SwiftShader)
    - `dao-suong-mu` (`-40.5, 1.5, 4.0`): **56/90 draw calls** (mở `56` / gọn `56`) · `74,3k` tam giác · `12 FPS` (TB `7`, SwiftShader)
  - Mobile dọc (`390×844`) & ngang (`844×390`): nút Bản đồ `44px`, minimap không chồng lấn joystick, biểu cảm hay thanh nút trên.
- **Deploy bản thử nghiệm:** **THÀNH CÔNG** trên kênh preview `demo-react` (`firebase hosting:channel:deploy demo-react --expires 30d`, không đụng kênh live):
  - URL preview: `https://vvss-b7a49--demo-react-g7duiaip.web.app/game3d` (`version c1b7b3f453ed456f`, hết hạn `2026-12-31`)
- **Ghi chú cho Phần sau (Pha 3 · `T08..T10`):** Toàn bộ Pha 2 (`T04..T07`) đã hoàn tất, còn dư `22–34` draw calls dưới ngưỡng `90` ở mọi vùng. Khi triển khai 15 kho báu 3D (`T08`), Radar Rồng Hồng & Bản Đồ Kho Báu (`T09`) và 4 câu đố môi trường (`T10`), tiếp tục dùng `InstancedMesh`/`mergeGeometries` và gọi `dispose()` sạch khi unmount.


---

## 2026-12-01 17:19 · T08..T10 (hoàn tất Pha 3) — 15 Kho Báu 3D, Radar Rồng Hồng, Bản Đồ Xé Mảnh & 4 Câu Đố Môi Trường
- **Tóm tắt:** Hoàn thiện trọn vẹn Pha 3 (`T08`–`T10`):
  - **T08:** Bố trí 15 kho báu 3D (3 điểm/đảo: gò cát lấp lánh, rương khóa cổ ngữ soi Đèn Lồng ban đêm, 2 Đại Rương Di Sản) bằng `InstancedMesh` + `mergeGeometries` kèm `dispose()`; tương tác đào/mở bằng phím `F` & nút chạm, hoạt ảnh cúi đào, hạt đất/kim tuyến, rương trồi bật nắp và đồng bộ Xu/EXP idempotent vào `localStorage` + RTDB `players/{uid}`.
  - **T09:** Radar cảm ứng Rồng Hồng (*Hot/Cold AI* bán kính `12m`) bay lệch hướng về kho báu khả dụng gần nhất, tỏa vòng sáng hồng ấm & nhịp `play('radar', warmth)` nhanh dần theo khoảng cách; thêm 3 Mảnh Bản Đồ Cổ và modal `TreasureMapModal.jsx` vẽ tay giấy dó mực tàu chỉ vị trí 2 Đại Rương (`the2`, `the6`).
  - **T10:** Xây 4 câu đố môi trường 3D (`Puzzles.jsx`, `puzzleActivity.js`): Trống Đồng Cộng Hưởng (`lang`, nhận `the1`), 3 Trụ Đèn Đá `1010 → 1054 → 2010` ban đêm (`doi-truc`, mở rương `the3`), nhặt Thấu kính + Dầu tràm leo cầu thang ngoài thắp luồng sáng xoay Hải Đăng Đông (`hai-dang`, lưu bền vững `lighthouseLit = true`), và Đom Đóm Dẫn Đường ban đêm (`cho-noi`, mở rương ẩn `the5`).
  - **Sửa lỗi trong bước review Antigravity:** Sửa hoạt ảnh gập chân khi cúi đào trong `Voyage.jsx` (tỉ lệ theo `sitBlend`, tắt đá chân khi đào), thêm null-guard cho `useFrame` trong `Treasures.jsx`, `Puzzles.jsx`, `Voyage.jsx`, và đổi font vẽ Canvas trong `TreasureMapModal.jsx` sang `--vv-font-serif` (`Playfair Display`) để hiển thị chuẩn dấu tiếng Việt.
- **File chính:**
  - `frontend/src/game/content/treasures.js` (tạo mới — 15 kho báu, 3 Mảnh Bản Đồ Cổ, 2 điểm nhặt bản đồ)
  - `frontend/src/game/world/Treasures.jsx` (tạo mới — gò cát/rương/ổ khóa/kim tuyến `InstancedMesh` + `dispose()`)
  - `frontend/src/game/ui/TreasureMapModal.jsx` (tạo mới — bản đồ mực tàu 3 mảnh ghép & Mảnh Ấn đã thu thập)
  - `frontend/src/game/world/Puzzles.jsx`, `frontend/src/game/world/puzzleActivity.js` (tạo mới — 4 câu đố môi trường, cầu thang Hải Đăng, shader luồng sáng xoay + `dispose()`)
  - `frontend/src/game/controls/input.jsx`, `frontend/src/game/audio/useHarborSound.js`, `frontend/src/game/progress/useHarborProgress.js`, `frontend/src/game/world/Voyage.jsx`, `frontend/src/game/GameRoute.jsx`, `frontend/src/game/game.css`
  - `TASKS.md`, `LOG.md`
- **Build & Playtest thực tế (`vite preview` + Chrome headless CDP 1280×800, DPR 1, SwiftShader — `0` lỗi console/WebGL/Audio):**
  - `node scripts/verify-t02-registry.mjs` & `node scripts/verify-t04-terrain.mjs` & logic check Pha 3 (15 kho báu, 3 mảnh bản đồ, 4 câu đố): **PASS**.
  - `npm --prefix frontend run build`: **PASS** (`0` lỗi, `722 modules transformed`, `8.94s`).
  - `/game3d` thường: hiện `Làng Bến`, ẩn debug, minimap & nút `Kho báu 0/15`, mở `TreasureMapModal` hiển thị đủ 3 mảnh giấy dó mực tàu chuẩn dấu tiếng Việt; đào gò cát `(2, 4)` bằng phím `F` tăng `1/15` (`+8 Xu`, `+15 EXP`) và giữ nguyên sau reload; thoát/vào lại SPA sạch (`0` WebGL / `0` AudioContext rò rỉ).
  - Đo 5 vùng `?debug&tp=` (Ngày / Đêm — tất cả đều `< 90 draw calls`):
    - `lang` (`0.0, 0.7, 3.5`): **69 / 70 draw calls** (lúc đang đào `69`) · `137,3k / 137,5k` tam giác · `5–8 FPS` (SwiftShader)
    - `doi-truc` (`0.0, 1.2, -26.5`): **67 / 68 draw calls** · `132,4k / 132,6k` tam giác · `5–8 FPS` (SwiftShader)
    - `hai-dang` (`35.5, 0.8, 2.0`): **71 / 72 draw calls** (đêm khi Hải Đăng đã thắp luồng sáng xoay: **74/90**) · `111,7k / 111,9k` tam giác · `6–9 FPS` (SwiftShader)
    - `cho-noi` (`-1.5, 0.7, 30.5`): **73 / 75 draw calls** · `117,6k / 117,8k` tam giác · `3–6 FPS` (SwiftShader)
    - `dao-suong-mu` (`-40.5, 1.5, 4.0`): **59 / 60 draw calls** · `76,1k / 76,3k` tam giác · `7–8 FPS` (SwiftShader)
- **Deploy bản thử nghiệm:** **THÀNH CÔNG** trên kênh preview `demo-react` (`firebase hosting:channel:deploy demo-react --expires 30d`, không đụng kênh live):
  - URL preview: `https://vvss-b7a49--demo-react-g7duiaip.web.app/game3d` (`version 5e8fde9defb5c892`, hết hạn `2026-12-31 17:18:53`)
- **Ghi chú cho Phần sau (Pha 4 · `T11..T13`):** Toàn bộ Pha 3 (`T08..T10`) đã hoàn tất; hiện còn dư **15–30 draw calls** dưới ngưỡng cứng `90` (vùng nặng nhất là `cho-noi` ban đêm `75/90`). Khi làm Câu cá (`T11`), Đường Đua Thuyền Hoa Đăng (`T12`) và Sạp Phụ Kiện (`T13`), tiếp tục dùng `InstancedMesh` / `mergeGeometries` (đặc biệt cho 10 Cổng Hoa Đăng ở `cho-noi`) và gọi `dispose()` sạch khi unmount.


---

## 2026-12-01 18:02 · T11..T13 (hoàn tất Pha 4) — Câu Cá & Chai Thư, Đường Đua Thuyền Hoa Đăng & Sạp Phụ Kiện Rồng Hồng
- **Tóm tắt:** Hoàn thiện trọn vẹn Pha 4 (`T11`–`T13`) theo thẩm mỹ Sơn Mài & Giấy Dó và giữ vững ngân sách `< 90 draw calls`:
  - **T11:** Xây hệ thống Câu Cá & Vớt Chai Thư 3D tại cầu gỗ, chòi câu Rừng Tràm Nam (`Archipelago.jsx`) và trên thuyền: nhấn `F` hoặc nút chạm thả phao nổi theo sóng, thanh canh nhịp 1 nút bấm (`FishingBar.jsx`), 8 loài cá Việt + Đồ Gốm Cổ + Chai Thư Ký Ức (mở Mảnh Dòng Nước & dẫn sang hồ sơ Gia Định trên Vietverse Explore) kèm Sổ cá `X/8` lưu bền vững.
  - **T12:** Dựng Đường Đua Thuyền Hoa Đăng 45 giây tại `cho-noi` (`BoatRace.jsx`, `boatRace.js`) gồm 1 cổng xuất phát + 10 cổng hoa đăng (`InstancedMesh`) và dải nước tăng tốc (`mergeGeometries`) kèm `dispose()`. Hỗ trợ xuất phát bằng phím `E` hoặc chèo qua cổng đúng chiều, lưu kỷ lục `bestRaceSec`, thưởng `+18 Xu` và trao **Mảnh Ấn 5 (`the5.png`)** lần đầu.
  - **T13:** Dựng Sạp Phụ Kiện Bến Vạn Sắc tại `lang` (`ShopModal.jsx`, `shopItems.js`, `ShopAccessories.jsx`): mua & trang bị Áo Ngũ Thân Sơn Mài, Nón Quai Thao, 2 đèn lồng (Cá Chép / Hoa Sen), 3 phụ kiện 3D gắn trực tiếp lên Rồng Hồng (Nón Lá Mini đội lệch trên sừng, Khăn Đỏ Son thêu chỉ vàng, Vòng Ngọc Cổ), cùng 2 nâng cấp tốc độ chèo (`2.8 → 3.5 m/s`) và tầm Radar Rồng (`12m → 18m`), đồng bộ giao dịch an toàn vào `localStorage` (chế độ khách) & RTDB `players/{uid}`.
  - **Sửa lỗi trong bước review Antigravity:** Bổ sung null-guard & bounds-guard trong `BoatRace.jsx`, `Voyage.jsx`, `FishingBar.jsx`; bảo vệ `dialog.open` và đóng modal khi bấm nền ngoài trong `HarborActivityDialog.jsx`; đồng bộ `cursor: pointer`, viền đồng và chiều cao chạm `44px` trên mobile cho nút `.harbor-journal-trigger` trong `game.css`.
- **File chính:**
  - `frontend/src/game/content/fishing.js`, `frontend/src/game/ui/FishingBar.jsx`, `frontend/src/game/ui/HarborActivityDialog.jsx` (tạo mới)
  - `frontend/src/game/content/boatRace.js`, `frontend/src/game/world/BoatRace.jsx` (tạo mới)
  - `frontend/src/game/content/shopItems.js`, `frontend/src/game/ui/ShopModal.jsx`, `frontend/src/game/actors/ShopAccessories.jsx` (tạo mới)
  - `frontend/src/game/actors/GlbTravelers.jsx`, `frontend/src/game/actors/Travelers.jsx`, `frontend/src/game/world/Harbor.jsx`, `frontend/src/game/world/Archipelago.jsx`, `frontend/src/game/world/Voyage.jsx`, `frontend/src/game/progress/useHarborProgress.js`, `frontend/src/game/GameRoute.jsx`, `frontend/src/game/game.css`
  - `TASKS.md`, `LOG.md`
- **Build & Playtest thực tế (`vite preview` + Chrome headless CDP 1280×800 & mobile `390×844`, DPR 1, SwiftShader — `0` lỗi runtime/console/WebGL/Audio):**
  - `node scripts/verify-t02-registry.mjs` & `node scripts/verify-t04-terrain.mjs`: **PASS**.
  - `npm --prefix frontend run build`: **PASS** (`0` lỗi, `730 modules transformed`, `10.00s`).
  - `/game3d` thường: hiện `Làng Bến`, ẩn debug, minimap & nút `Sổ cá 0/8` mở đủ 8 loài cá, thoát/vào lại SPA sạch (`0` WebGL / `0` AudioContext rò rỉ); mobile `390×844` không tràn ngang, nút `Sổ cá` cao `44px`.
  - Thử nghiệm đầy đủ T11–T13 trực tiếp trong trình duyệt:
    - **Sạp Phụ Kiện (`lang`):** mua & trang bị đủ 6 món (gồm Nón Lá Mini, Khăn Đỏ Son, Vòng Ngọc Cổ trên Rồng Hồng 3D) + 2 nâng cấp (`220 → 43 Xu`), hiển thị chuẩn trên Rồng Hồng & Nhà khám phá, giữ nguyên sau reload (**73/90 draw calls**, `157,8k` tam giác).
    - **Câu Cá (`lang` Cầu Vòm Nam):** thả phao bằng `F`, hủy (`Thu phao`) sạch, kéo đúng vùng xanh bắt được `Cá bống tượng` (`+9 Xu`, `Sổ cá 1/8`, **80/90 draw calls**, `112,0k` tam giác).
    - **Đua Thuyền Hoa Đăng (`cho-noi`):** lên thuyền gần cổng xuất phát, chạy trọn `10/10` cổng trong `16.61s` (`+18 Xu`, kỷ lục mới, mở **Mảnh Ấn 5 · Múa rối nước**), lưu bền vững `bestRaceSec` & `heritageSeals.the5` (**81–83/90 draw calls** lúc bắt đầu/đua, **75/90** lúc về đích).
  - Đo 5 vùng `?debug&tp=` (Ngày / Đêm — tất cả `< 90 draw calls`):
    - `lang` (`0.0, 0.7, 3.5`): **69 / 70 draw calls** · `137,5k / 137,7k` tam giác · `3–4 FPS` (SwiftShader)
    - `doi-truc` (`0.0, 1.2, -26.5`): **67 / 68 draw calls** · `132,6k / 132,8k` tam giác · `5–7 FPS` (SwiftShader)
    - `hai-dang` (`35.5, 0.8, 2.0`): **71 / 73 draw calls** · `111,9k / 112,1k` tam giác · `3–6 FPS` (SwiftShader)
    - `cho-noi` (`-1.5, 0.7, 30.5`): **75 / 76 draw calls** · `124,0k / 124,2k` tam giác · `5–8 FPS` (SwiftShader)
    - `dao-suong-mu` (`-40.5, 1.5, 4.0`): **59 / 60 draw calls** · `76,1k / 76,3k` tam giác · `4–8 FPS` (SwiftShader)
- **Deploy bản thử nghiệm:** **THÀNH CÔNG** trên kênh preview `demo-react` (`firebase hosting:channel:deploy demo-react --expires 30d`, không đụng kênh live):
  - URL preview: `https://vvss-b7a49--demo-react-g7duiaip.web.app/game3d` (`version c79a4655eaa1d5e0`, hết hạn `2026-12-31 18:01:27`)
- **Ghi chú cho Phần sau (Pha 5 · `T14..T15`):** Toàn bộ Pha 4 (`T11..T13`) đã hoàn tất. Khi triển khai 7 hốc Mảnh Ấn phát sáng trên Quảng Trường Trống Đồng, cơ chế tan sương Đảo Sương Mù (`lighthouseLit && >= 4` Mảnh Ấn), Lễ Hội Hoa Đăng Hồi 4 và Hộ Chiếu PNG (`T14`–`T15`), lưu ý vùng nặng nhất khi đang đua thuyền ở `cho-noi` đạt **83/90 draw calls**, nên mọi hiệu ứng mới (đèn trời, hoa đăng, pháo hoa, hốc Mảnh Ấn) cần tiếp tục dùng `InstancedMesh` / `mergeGeometries` hoặc tái sử dụng mesh sẵn có và gọi `dispose()` đầy đủ.


---

## 2026-12-01 18:28 · T14..T15 (hoàn tất Pha 5) — 7 Mảnh Ấn, Mở Khóa Đảo Sương Mù, Lễ Hội Hồi 4 & Hộ Chiếu PNG
- **Tóm tắt:** Hoàn thiện trọn vẹn Pha 5 (`T14`–`T15`) theo bảng màu Sơn Mài & Giấy Dó và giữ vững ngân sách `< 90 draw calls`:
  - **T14:** Ánh xạ đủ 7 Mảnh Ấn (`the1`–`the7`) từ `cardCatalog.js` lên 7 hốc Trống Đồng (`PlacedSeals` dùng `InstancedMesh` trên `Archipelago.jsx`), cho phép đặt ấn tại Quảng Trường Trống Đồng hoặc Bàn Triện Xưởng In (`SealStationModal`, tab `Mảnh Ấn` trong `AtlasDeckModal.jsx`) và lưu tách bạch `heritageSeals` / `placedSeals` vào `localStorage` + RTDB `players/{uid}/harborProgress`. Thực thi chặt điều kiện mở khóa Đảo Sương Mù (`lighthouseLit === true` VÀ `>= 4` Mảnh Ấn đã đặt): sương dạt dần trên cả 3D (`MistCurtain`) lẫn `MinimapHud`, mở lối cập bến vào `dao-suong-mu` và kích hoạt Miếu Cổ Rồng Lạc Hồng thỉnh **Mảnh Ấn 7 · Phố cổ Hội An (`the7.png`)**.
  - **T15:** Khi đặt `the7` kích hoạt **Lễ Hội Hoa Đăng Toàn Quần Đảo** (tự chuyển Đêm Đèn Lồng, đèn trời + hoa đăng + pháo hoa giấy dó bằng 3 `InstancedMesh` không đổ bóng kèm `dispose()`, nhạc ngũ cung `festival`). Thêm **Hộ Chiếu Nhà Thám Hiểm Vietverse** (`PassportModal.jsx`) xem trước & tải PNG `1080×1350` sắc nét (tên người chơi, kho báu `X/15`, lá bài Bản Sắc `X/7`, loài cá `X/8`, kỷ lục đua thuyền, 7 chấm Mảnh Ấn đã đặt, triện đỏ son & wordmark `VIETVERSE`, kèm liên kết `/explore`, `/ar`, `/profile`). Cập nhật toàn diện `scripts/playtest-harbor.mjs` cho bản đồ V2 và quy trình regression.
  - **Sửa lỗi trong bước review Antigravity:** Bổ sung guard `element.open` cho `showModal()`/`close()` trong `PassportModal.jsx` và `SealStationModal` (`StampRitualModal.jsx`), đặt `visible={false}` khởi tạo + guard `instanceColor` cho `FestivalLights` trong `LivingWorld.jsx` tránh nháy khung đầu tại gốc tọa độ, và mở trực tiếp `SealStationModal` khi nhấp 3D Bàn Triện nếu người chơi đang có Mảnh Ấn chờ đặt.
- **File chính:**
  - `frontend/src/game/ui/PassportModal.jsx` (tạo mới — xem trước & xuất Hộ chiếu PNG `1080×1350`)
  - `frontend/src/game/content/chapters.js`, `frontend/src/game/progress/useHarborProgress.js`, `frontend/src/game/world/Archipelago.jsx`, `frontend/src/game/world/LivingWorld.jsx`, `frontend/src/game/world/Voyage.jsx`, `frontend/src/game/audio/useHarborSound.js`
  - `frontend/src/game/ui/StampRitualModal.jsx`, `frontend/src/game/ui/AtlasDeckModal.jsx`, `frontend/src/game/ui/MinimapHud.jsx`, `frontend/src/game/ui/DebugOverlay.jsx`, `frontend/src/game/GameRoute.jsx`, `frontend/src/game/game.css`
  - `scripts/playtest-harbor.mjs`, `TASKS.md`, `LOG.md`
- **Build & Playtest thực tế (`vite preview` + Chrome headless CDP 1280×800, mobile dọc `390×844` & ngang `844×390`, DPR 1, SwiftShader — `0` lỗi WebGL/Audio/console):**
  - `node scripts/verify-t02-registry.mjs` & `node scripts/verify-t04-terrain.mjs`: **PASS**.
  - `npm --prefix frontend run build`: **PASS** (`0` lỗi, `731 modules transformed`, `9.86s`).
  - `node scripts/playtest-harbor.mjs`: **PASS** toàn bộ chuỗi kiểm thử (tải GLB, biểu cảm, Sổ cá, Đèn Lồng, 4 chu kỳ thoát/vào `/game3d` còn `0` WebGL & `0` AudioContext rò rỉ, 3 Dấu Mực Đêm, đào kho báu, lên thuyền/câu cá/đua/cập bờ, khóa/mở Đảo Sương Mù đúng cả 2 nhánh `4 ấn thiếu đèn` & `có đèn thiếu ấn thứ 4`, thỉnh `the7` tại Miếu Cổ, đặt `the7` khai hội Hồi 4, tải file `vietverse-ho-chieu-nha-tham-hiem.png` chuẩn header PNG `1080×1350`, lưu bền vững sau reload, điều khiển bàn phím/joystick/mobile, kiểm tra legacy `/minigame`).
  - Kiểm thử bổ sung: nghi thức Dập Triện In Bài cũ (`StampRitualModal`) **PASS**; Hộ chiếu trên mobile ngang `844×390` gọn trong khung (`720×343`); đỉnh draw calls khi bật đồng thời Lễ hội Hồi 4 + 3/3 khôi phục in bài + 7/7 Mảnh Ấn + ban đêm: `lang` **77/90** (`151,4k` tam giác), `cho-noi` **83/90** (`137,5k` tam giác).
  - Đo 5 vùng `?debug&tp=` (Khóa Ngày / Khóa Đêm / Lễ hội Đêm — tất cả `< 90 draw calls`):
    - `lang` (`0.0, 0.7, 3.5`): **69 / 70 / 75 draw calls** (đỉnh burst pháo hoa tại Trống Đồng **82/90**) · `137,1k / 137,3k / 150,5k` tam giác · `7–8 FPS` (SwiftShader)
    - `doi-truc` (`0.0, 1.2, -26.5`): **67 / 68 / 73 draw calls** · `132,3k / 132,5k / 146,4k` tam giác · `7–9 FPS` (SwiftShader)
    - `hai-dang` (`35.5, 0.8, 2.0`): **71 / 73 / 79 draw calls** · `111,5k / 111,7k / 125,2k` tam giác · `8–10 FPS` (SwiftShader)
    - `cho-noi` (`-1.5, 0.7, 30.5`): **75 / 77 / 81 draw calls** · `123,6k / 123,8k / 136,5k` tam giác · `9 FPS` (SwiftShader)
    - `dao-suong-mu` (`-40.5, 1.5, 4.0`): **58 / 59 / 64 draw calls** · `75,7k / 75,9k / 89,1k` tam giác · `9–10 FPS` (SwiftShader)
- **Deploy bản thử nghiệm:** **THÀNH CÔNG** trên kênh preview `demo-react` (`firebase hosting:channel:deploy demo-react --expires 30d`, không đụng kênh live):
  - URL preview: `https://vvss-b7a49--demo-react-g7duiaip.web.app/game3d` (`version 12de7769238cc490`, hết hạn `2026-12-31 18:28:15`)
- **Ghi chú cho Phần sau (Pha 6 · `T16`):** Toàn bộ lộ trình cốt lõi Quần Đảo Bến Vạn Sắc V2 (`T01`–`T15`) đã hoàn tất và ổn định `< 90 draw calls`. Bước tiếp theo (`T16`) tập trung mở rộng hệ thống âm thanh V2 theo vùng & sự kiện (`useHarborSound`), nút bật/tắt & thanh âm lượng lưu lựa chọn (không ảnh hưởng draw calls WebGL).


---

## 2026-12-01 18:54 · T16 (Pha 6) — Hệ Thống Âm Thanh V2 Theo 5 Vùng, 17 Sự Kiện & Bảng Chỉnh Âm Lượng
- **Tóm tắt:** Hoàn thiện hệ thống âm thanh Web Audio tổng hợp V2 cho Quần Đảo Bến Vạn Sắc:
  - **Cảnh âm thanh 5 vùng (`soundscape.js`):** Phối 6 lớp âm nền (sóng, dế đêm, gió, chim ngày, lá trúc, tiếng gỗ neo thuyền) chuyển mượt theo từng vùng (`lang`, `doi-truc`, `hai-dang`, `cho-noi`, `dao-suong-mu`) và thời điểm ngày/hoàng hôn/đêm.
  - **17 hiệu ứng sự kiện:** Bổ sung đầy đủ âm riêng cho toàn bộ lệnh `play(...)` (`dig`, `latch`, `chest`, `fish-cast`, `fish-catch`, `fish-miss`, `puzzle-complete`, `seal`, `radar` đổi cao độ theo độ gần, cùng `stamp`, `festival`, `chime`, `ink`, `drum`, `wood`, `splash`, `sand`).
  - **Điều khiển & vòng đời an toàn (`useHarborSound.js`, `GameRoute.jsx`, `input.jsx`):** Giữ nút bật/tắt + thêm bảng trượt âm lượng `0%–100%` theo bảng màu Sơn Mài & Giấy Dó, lưu lựa chọn vào `localStorage`, tuyệt đối không tạo `AudioContext` trước tương tác thật (`event.isTrusted`), tạm dừng khi ẩn tab và giải phóng sạch khi tắt/rời `/game3d`. Phím `Space`/`Arrow`/`Escape` trong bảng âm lượng không làm nhân vật nhảy hay di chuyển.
  - **Sửa lỗi trong bước review Antigravity:** Nâng độ ưu tiên selector `.harbor-audio-controls .harbor-sound` trong `game.css` để không bị `.harbor-emote-btn { min-width: 42px }` ghi đè trên màn hình `<= 760px`, giữ đủ kích thước chạm `>= 44px` trên mobile.
- **File chính:**
  - `frontend/src/game/audio/soundscape.js` (tạo mới — tổng hợp 6 lớp âm nền 5 vùng & 17 hiệu ứng Web Audio + `close()`)
  - `frontend/src/game/audio/useHarborSound.js` (quản lý trạng thái bật/tắt, âm lượng `0–100%`, lưu `localStorage`, mở khóa theo tương tác thật, suspend/resume theo tab, giải phóng sạch)
  - `frontend/src/game/GameRoute.jsx`, `frontend/src/game/game.css`, `frontend/src/game/controls/input.jsx`, `frontend/src/game/world/Voyage.jsx`, `frontend/src/game/world/puzzleActivity.js`
  - `TASKS.md`, `LOG.md`
- **Build & Playtest thực tế (`vite preview` + Chrome headless CDP 1280×800, mobile dọc `390×844` & ngang `844×390`, DPR 1, SwiftShader — `0` lỗi console/WebGL/Audio):**
  - `node scripts/verify-t02-registry.mjs` & `node scripts/verify-t04-terrain.mjs`: **PASS**.
  - `npm --prefix frontend run build`: **PASS** (`0` lỗi, `732 modules transformed`, `10.28s`).
  - `node scripts/playtest-harbor.mjs`: **PASS** toàn bộ regression (4 chu kỳ thoát/vào `/game3d` không rò rỉ WebGL/AudioContext, 3 Dấu Mực Đêm, kho báu, thuyền/câu cá/đua, Đảo Sương Mù, Lễ hội Hồi 4, Hộ chiếu PNG `1080×1350`, bàn phím & mobile).
  - Kiểm thử chuyên sâu T16 (`playtest-t16-audio`): **PASS** (im lặng trước tương tác thật kể cả sau reload khi đã bật; sự kiện giả lập không mở khóa; lưu/khôi phục trạng thái bật & mức âm lượng `0%`/`35%`/`65%`; mute & rời SPA đóng sạch `AudioContext`; `Space`/`Arrow`/`Escape` trên bảng âm lượng không làm nhân vật nhảy/đi; `5/5` phối âm vùng khác biệt & chuyển lớp dế ban đêm; mobile dọc/ngang nút chạm & thanh trượt `>= 44px`, bảng gọn trong khung hình, không tràn ngang).
  - Đo 5 vùng `?debug&tp=` (Khóa Ngày / Khóa Đêm / Lễ hội Đêm — tất cả `< 90 draw calls`):
    - `lang` (`0.0, 0.7, 3.5`): **69 / 70 / 75 draw calls** (đỉnh `78`) · `137,1k / 137,3k / 151,1k` tam giác · `5–7 FPS` (SwiftShader)
    - `doi-truc` (`0.0, 1.2, -26.5`): **67 / 68 / 73 draw calls** · `132,3k / 132,5k / 145,9k` tam giác · `7–9 FPS` (SwiftShader)
    - `hai-dang` (`35.5, 0.8, 2.0`): **71 / 73 / 79 draw calls** · `111,5k / 111,7k / 124,6k` tam giác · `8–10 FPS` (SwiftShader)
    - `cho-noi` (`-1.5, 0.7, 30.5`): **75 / 77 / 81 draw calls** · `123,6k / 123,8k / 137,0k` tam giác · `8–12 FPS` (SwiftShader)
    - `dao-suong-mu` (`-40.5, 1.5, 4.0`): **58 / 59 / 64 draw calls** · `75,7k / 75,9k / 89,4k` tam giác · `7–9 FPS` (SwiftShader)
- **Deploy bản thử nghiệm:** **THÀNH CÔNG** trên kênh preview `demo-react` (`firebase hosting:channel:deploy demo-react --expires 30d`, không đụng kênh live):
  - URL preview: `https://vvss-b7a49--demo-react-g7duiaip.web.app/game3d` (`version 73893ae8f2b5017a`, hết hạn `2026-12-31 18:53:54`)
- **Ghi chú cho Phần sau:** `T17` đang chờ ảnh PNG thẻ bài & `cards.csv`; task mở tiếp theo là **`T18`** (chỉ viết tài liệu kiến trúc `docs/ONLINE_DESIGN.md`, không viết code).

---

## 2026-12-01 19:06 · T18 (Pha 7) — Tài Liệu Thiết Kế Kiến Trúc Online (`docs/ONLINE_DESIGN.md`)
- **Tóm tắt:** Hoàn thành tài liệu thiết kế kiến trúc trực tuyến cho Bến Vạn Sắc (`docs/ONLINE_DESIGN.md`, không thay đổi code tính năng) để chốt trước khi triển khai `T19`–`T27`:
  - So sánh chi tiết Firebase RTDB, Cloud Firestore và máy chủ thời gian thực riêng (Colyseus / Socket.IO) trên 5 hạng mục: vị trí 3D (`10 Hz`), chat (vùng/riêng/đội), bạn bè & hiện diện, lập đội, và minigame/xếp hạng.
  - Đề xuất mô hình kết hợp **Firebase Auth + RTDB hiện diện (`onDisconnect`) + Cloud Firestore (hồ sơ công khai, quan hệ, đội, chat, kết quả/biên nhận thưởng) + Colyseus (một tiến trình Singapore, phòng khám phá tối đa 12 người, đồng bộ 10 Hz, mô phỏng 20 bước/giây)** với lý do rõ ràng so với Socket.IO.
  - Định nghĩa giới hạn phòng (`12` người khám phá, `4` người/đội, `2–8` người quiz/đua thuyền, `2` người ghép thẻ), kế hoạch giữ ngân sách dựng hình V2 `< 90 draw calls` (nhân vật từ xa bằng `InstancedMesh` + nội suy `150–200 ms`, nhãn tên/bong bóng HTML giới hạn hiển thị), lộ trình di chuyển dữ liệu bạn bè cũ / luồng legacy `players` / ví Xu-EXP an toàn, mô hình chi phí 3 kịch bản (`1`, `4`, `10` phòng đầy — đã đối chiếu chính xác toàn bộ phép tính và 9/9 liên kết nội bộ), bảng 5 nhóm rủi ro + tiêu chí kiểm thử, và kế hoạch triển khai từng bước `T19`–`T27`.
- **File chính:**
  - `docs/ONLINE_DESIGN.md` (tạo mới — tài liệu thiết kế online T18)
  - `TASKS.md`, `LOG.md`
- **Build & Kiểm thử:**
  - `npm --prefix frontend run build`: **PASS** (`0` lỗi, `732 modules transformed`, `9.90s`).
  - `node scripts/verify-t02-registry.mjs` & `node scripts/verify-t04-terrain.mjs`: **PASS**.
  - Kiểm tra tự động tài liệu: `9/9` liên kết nội bộ hợp lệ, đối chiếu khớp toàn bộ 3 kịch bản chi phí RTDB/Firestore/Colyseus và các điểm tích hợp legacy (`ProfilePage.jsx`, `minigame.html`, `play.html`).
  - Số đo FPS / draw calls / tam giác: `T18` chỉ giao tài liệu, không sửa cảnh 3D (giữ nguyên mốc đo T16 đã xác nhận `< 90 draw calls` tại cả 5 vùng: `lang` `69–75`, `doi-truc` `67–73`, `hai-dang` `71–79`, `cho-noi` `75–81`, `dao-suong-mu` `58–64`).
- **Deploy bản thử nghiệm:** **THÀNH CÔNG** trên kênh preview `demo-react` (`firebase hosting:channel:deploy demo-react --expires 30d`, không đụng kênh live):
  - URL preview: `https://vvss-b7a49--demo-react-g7duiaip.web.app/game3d` (`version fbd68cb09d324276`, hết hạn `2026-12-31 19:06:04`)
- **Ghi chú cho Phần sau:** Chờ người dùng duyệt `docs/ONLINE_DESIGN.md` (kiến trúc Firebase + Colyseus, trần 12 người/phòng, ngân sách pilot, thời hạn lưu chat/báo cáo, phương án chuyển dữ liệu bạn bè cũ & ví Xu/EXP) trước khi mở **`T19`** (và chờ ảnh PNG thẻ bài + `cards.csv` để mở **`T17`**).

---

## 2026-12-01 · 20:54 (UTC+7) · Tổng kiểm tra A–Z & Deploy Demo

- Rà soát T01–T16 và T18 trên `demo-react`. Kiểm tra kết nối giữa UI, cảnh 3D và lưu tiến trình, các export V1, tài liệu kiến trúc online, bảng màu và vòng đời tài nguyên Three.js. Ba GLB từ 139–346 KB. Hai tệp bàn giao tạm đã vắng mặt. T17 và T19–T27 giữ trạng thái chờ.
- Bổ sung giải phóng shadow render target khi rời cảnh. Bỏ nhánh tự động vô hiệu hóa sandbox trong bộ điều phối. Kiểm thử mở trực tiếp `?debug` và toàn bộ liên kết `?debug&tp=` bên cạnh nút dịch chuyển.
- Build production đạt 0 lỗi (732 module), còn cảnh báo kích thước chunk. Hai kiểm thử registry và địa hình đều đạt.

| Vùng | FPS ngày / đêm / lễ hội | Draw calls đỉnh ngày / đêm / lễ hội | Tam giác ngày / đêm / lễ hội |
| --- | ---: | ---: | ---: |
| Làng Bến | 6 / 6 / 7 | 69 / 70 / 78 | 137.122 / 137.322 / 151.050 |
| Đồi Trúc | 7 / 8 / 6 | 67 / 68 / 73 | 132.262 / 132.462 / 145.878 |
| Hải Đăng Đông | 9 / 9 / 7 | 71 / 73 / 79 | 111.492 / 111.694 / 124.890 |
| Chợ Nổi Nam | 8 / 6 / 8 | 75 / 77 / 81 | 123.592 / 123.794 / 136.754 |
| Đảo Sương Mù | 9 / 8 / 8 | 58 / 59 / 64 | 75.650 / 75.850 / 89.674 |

Đo qua Chrome headless SwiftShader, 1280 × 800, DPR 1. FPS là số đo trên trình dựng hình phần mềm.

Kịch bản xuất Hộ chiếu chờ file PNG thật sau sự kiện tải xong của Chrome và giữ lỗi kiểm thử gốc khi tệp đã được Chrome dọn.

**Preview Firebase** · [Bến Vạn Sắc V2](https://vvss-b7a49--demo-react-g7duiaip.web.app/game3d) · kênh `demo-react`, phiên bản `bfa53ff3b3c73a4c`, hết hạn 20:58 ngày 31/12/2026 (UTC+7).

## 2026-12-01 · 21:51 (UTC+7) · Áo dài truyền thống và tóc nhân vật

- Chỉnh hai mẫu người chơi và hình dự phòng về phom áo dài cổ đứng, tay dài, xẻ hông thành hai tà mặc ngoài quần. Hai tà có khớp riêng để theo bước chạy và tư thế ngồi. Màu đỏ sơn mài trong Sạp dùng lại mã vật phẩm cũ để giữ trang bị đã mua.
- Làm lại lớp tóc phủ đỉnh và gáy, giữ bím nữ. Kiểm tra ở chế độ Tóc tự nhiên trong Tủ đồ, xoay nhiều góc và lưu ngoại hình nữ để vào game. Blender kiểm tra phần mesh đã sửa. GLB nam 278.920 byte (5.908 tam giác), GLB nữ 315.292 byte (7.336 tam giác).
- Build production đạt 0 lỗi. Chrome SwiftShader ở 1280 × 900, DPR 1, đo mẫu khi dùng nhân vật nữ: Làng Bến 48 draw calls / 4 FPS / 131.862 tam giác, Đồi Trúc 46 / 5 / 124.602, Hải Đăng 50 / 4 / 100.152, Chợ Nổi 55 / 5 / 118.524, Đảo Sương Mù 38 / 4 / 70.582.
- [Preview Tủ đồ](https://vvss-b7a49--demo-react-g7duiaip.web.app/profile#nhan-vat) · kênh `demo-react`, bản `78a897723290d97f`, hết hạn 21:53 ngày 31/12/2026 (UTC+7). Đã đối chiếu SHA-256 của cả hai GLB được phục vụ từ xa với bản build cục bộ.

## 2026-12-02 · T17 (làm dở) — Chuyển ảnh bộ bài sang WebP & dữ liệu 58 lá

- Chuyển 99 ảnh PNG gốc trong `assets-src/cards/Cards/Final` (1417×2125, ~420 MB) sang WebP hai cỡ: `frontend/public/assets/cards/full/` (rộng 900px) và `thumb/` (rộng 400px), tổng 19,2 MB. Tên chuẩn hóa theo id: `do-0.webp`, `do-0-back.webp`, `phep-do-trongdong.webp`, `dacbiet-saoviet.webp`, `back.webp` (mặt sau chung của lá phép và lá đặc biệt). Ảnh gốc được thêm vào `.gitignore`.
- `cards.csv` mở rộng thành 58 lá: 40 lá thường, 16 lá phép (Hoa Sen, Lúa Gạo, Rồng Việt, Trống Đồng × 4 màu), 2 lá đặc biệt (Sao Việt, Múa Rối Nước). Thêm cột `loai` và `moTa`; 40 câu mô tả được chép từ mặt sau lá thường. Sửa tên theo chữ in trên lá: Bánh bột lọc, Múa xòe Thái.
- Script mới: `scripts/cards/convert-cards.mjs` (cần `sharp` cài ngoài dự án qua `SHARP_DIR`), `scripts/cards/build-deck.mjs` (sinh `frontend/src/game/content/deckCards.js` và kiểm tra đủ ảnh). `cardCatalog.js` thêm `DECK_CARDS`, `DECK_CARD_BY_ID`, `getDeckCard`; API cũ `the1–the7` giữ nguyên.
- Build production 0 lỗi. Dữ liệu bộ bài nằm trong chunk game, không vào chunk trang chủ. Không đổi cảnh 3D nên không đo lại draw calls.
- **Còn chờ người dùng:** ánh xạ 7 Mảnh Ấn sang bộ bài mới (Văn Miếu chưa có lá tương ứng), tác dụng của lá phép và lá đặc biệt, số lượng mỗi lá trong bộ in. Sau đó mới thay ảnh ở `HomePage`, `ExplorePage`, 3 NPC cũ, thẻ PNG chia sẻ và `/ar`.


## 2026-12-03 05:20 (UTC+7) - T19..T20 - Pha 7 · Online · Nền Tảng, Hiện Diện & Bạn Bè (autopilot 4 agent)

- **Quy trinh:** Architect (spec) -> QA viet test -> Builder (claude) -> QA kiem thu: PASS -> Reviewer: PASS.
- **Deploy:** Deploy kenh preview `demo-react` thanh cong: https://vvss-b7a49--demo-react-g7duiaip.web.app/game3d

### Builder (HANDOFF)
# HANDOFF — Builder · Pha 7 · Online · Nền Tảng, Hiện Diện & Bạn Bè

- **Phạm vi lô:** T19, T29, T20 (thứ tự trong `BATCH_PLAN.md`: T19 → T29 → T20). `BATCH_PLAN.md` ghi "Pham vi task: T19..T20", danh sách thực tế là T19, T29, T20.
- **Skill đã dùng:** `vietverse-web` cho cả 3 task (đều là `Skill: web`).
- **Test:** `node --test frontend/tests/`: **51/51 pass, 0 fail** (T19: 16, T29: 10, T20: 14, P7 hồi quy + biên: 8, baseline: 3). Không sửa test nào của QA.
- **Build:** `npm --prefix frontend run build`: **PASS**, 0 lỗi (chỉ còn cảnh báo cũ về chunk > 500 kB của three/firebase).

## Vòng sửa theo QA_REPORT.md + REVIEW.md (FAIL)
Skill: `vietverse-web`. Chỉ sửa các lỗi được nêu.

**QA Lỗi 1, 2, 3 + Review CHẶN #1 (bố cục HUD `/game3d`, vùng chạm 44px):**
- `frontend/src/game/GameRoute.jsx`: **đưa `.harbor-online-pill` và `.harbor-friends-trigger` ra khỏi `.harbor-top-actions`**, gom vào cụm mới `<div className="harbor-online-bar">` đặt đầu `.harbor-controls` (góc dưới-trái, ngay trên dải phím WASD / joystick). Thanh `.harbor-top-actions` trở lại đúng 8 nút như trước Pha 7, nên bố cục cũ, vị trí minimap và quest-pill không đổi (đúng T29 §6). Giữ nguyên class, `aria-*`, title, logic bật/tắt.
- Pill khách: thêm chấm trạng thái; chữ dài `"Đăng nhập để chơi cùng bạn"` (`.harbor-online-long`) trên desktop, chữ ngắn `"Chơi cùng bạn"` (`.harbor-online-short`) khi `any-pointer: coarse` hoặc `≤ 760px`. Link có `aria-label="Đăng nhập để chơi cùng bạn"`, `textContent` vẫn chứa chuỗi đầy đủ.
- `frontend/src/game/game.css`:
  - `.harbor-controls` thành flex cột (`align-items: flex-start; gap: 8px`). Joystick/phím vẫn ở đáy, chỉ thêm cụm online phía trên.
  - `.harbor-online-bar .harbor-home { min-height: 44px }` ở **mọi** kích thước (không còn bị `.harbor-top-actions .harbor-home { min-height: 32px }` ở ≤ 620px áp vào).
  - `≤ 620px` dọc: cụm xếp cột, `max-width: 104px`, `white-space: normal` (bỏ `nowrap`), nên không lấn sang bảng `.harbor-interact` (mép trái ≥ 122px ở 390px).
- Vị trí dự kiến (tính theo CSS, **chưa đo trên trình duyệt**):
  - 1280×800: cụm online ở `x 18..~250, y ~715..757`, phía trên dải phím. `.harbor-top-actions` như trước Pha 7 (bắt đầu `x ≈ 353`, cách `.harbor-heading` (right 227) khoảng 126px).
  - 844×390 (ngang): cụm online ở `y ~226..270`, phía trên joystick (`y 282..376`). Mép phải ≤ ~220px < mép trái `.harbor-interact` (~286px).
  - 390×844 (dọc): cụm ở `x 18..122`, đáy cách màn hình 120px, mỗi nút cao ≥ 44px.
- **Lệch spec cần ghi nhận:** T29 dòng 75 ghi "cạnh liên kết Vietverse ở góc trên". Builder chuyển xuống góc dưới-trái vì §6 "Không đổi layout HUD hiện có" và Reviewer đề xuất phương án này. Class `harbor-online-pill` giữ nguyên. Architect nên sửa câu trong spec cho khớp.

**Review NÊN SỬA #3 (đăng xuất để lại bản ghi "đang online"):**
- Mới: `frontend/src/online/shutdown.js` gồm `registerOnlineShutdown(fn)` và `shutdownOnline(timeoutMs = 2000)`. Không import gì, không bao giờ ném lỗi, có trần thời gian để không treo nút đăng xuất khi mất mạng.
- `frontend/src/online/hooks/useOnline.js`: khi `ready`, đăng ký `teardown` (trả về Promise của `stop()` presence + `store.dispose()`). Teardown tự hủy đăng ký và chỉ chạy một lần.
- `frontend/src/pages/ProfilePage.jsx`: nút Đăng xuất gọi `stopOnlineThenSignOut()`. Hàm này `import()` động `online/shutdown.js` (dùng chung instance với useOnline), chờ `shutdownOnline()` xong mới `signOut(auth)`. Nhờ vậy `remove(connPath)` và `set(lastSeen)` chạy khi `auth.uid` còn hợp lệ.

**Review #2 (rules nhánh `legacy` cho phép giả mạo bạn bè), #4, #5: CHƯA sửa.** #2 đang làm đúng spec T20 dòng 24, đổi là đổi hợp đồng. Rules cũng chưa deploy, và Reviewer ghi "trước khi deploy (T27)". Đề nghị Architect cập nhật spec T20/T27 (bỏ nhánh legacy, nhập bạn cũ qua lời mời). #4 là gợi ý cho T27. #5 thuộc quy trình commit của orchestrator, không phải code.

**Số đo sau vòng sửa:**
- Chunk trang chủ `index-*.js`: **81.61 kB** (gzip 26.35), so với baseline 80.95 kB là **+0.82%** (< 1%). Lần đầu thử import tĩnh `shutdown.js` vào ProfilePage cho ra 81.78 kB (+1.03%), nên đã đổi sang import động.
- Chunk mới `shutdown` 0.42 kB. `useOnline` 4.41 kB, `GameRoute` 208.54 kB, `FriendsPanel` 12.76 kB (không đổi).
- Draw calls: không đổi vì không sửa Canvas. QA đo lại `?debug&tp=` 5 vùng.

**QA cần soi:**
1. Đo lại rect ở 1280×800, 844×390, 390×844 cho cả trạng thái khách và đã đăng nhập (`Trực tuyến` + `Bạn bè` có badge).
2. Ban đêm: `.harbor-ink` ở góc trên-trái, không chạm cụm dưới-trái. Khi đang câu cá hoặc đua thuyền, kiểm `.harbor-interact` / `.harbor-activity-panel` (bên phải) không đè cụm online ở 390px dọc.
3. `/profile` đã đăng nhập: bấm Đăng xuất, kiểm `online/presence/{uid}/connections` bị xóa và `lastSeen` được ghi trước khi auth về null.

## T19 · Lớp giao tiếp online + hồ sơ công khai + mã bạn
Tạo mới:
- `frontend/src/online/config.js`: hằng số + `paths` (gồm sẵn khóa của T29/T20).
- `frontend/src/online/logic/friendCode.js`, `frontend/src/online/logic/names.js`: logic thuần, không import firebase/react/three.
- `frontend/src/online/store/memoryStore.js`: `createMemoryBackend()` với cây dữ liệu dùng chung, sentinel `serverTimestamp`, tự dọn nút cha rỗng, query (orderBy key/child, startAt/endAt/equalTo, limit), `subscribe`/`subscribeChildren` qua microtask, `onDisconnectSet` + `disconnect()`/`reconnect()`, khóa push 20 ký tự tăng dần, `flush`/`advance`/`dump`/`seed`. Có thêm `dispose()` trên client.
- `frontend/src/online/store/firebaseStore.js`: `createFirebaseStore({ rtdb, auth })`. Đây là file duy nhất trong `online/` import `firebase/database`; có `dispose()`. Lỗi quyền đọc của `subscribe` được coi là `null`, không ném lỗi.
- `frontend/src/online/transport/profileService.js`: `ensureProfile` / `getProfile` / `subscribeProfile` / `findByCode` / `searchByName` / `updateName`. Giữ chỗ mã bằng `transaction`, thử tối đa 5 lần. `rand` lấy theo thứ tự `opts.rand` → `config.rand` → `Math.random`.
- `frontend/src/online/transport/index.js`: `createOnline({ store, config })` gồm `profile`, `presence`, `friends`; `createFirebaseOnline()` import động `config/firebase.js` + `firebaseStore.js`, đọc `online/config` một lần và chỉ nhận các khóa đã biết, đúng kiểu.
- `database.rules.json` (gốc repo): nhánh `online/config`, `profiles` (`.indexOn: ["nameKey"]`, validate đủ trường, `createdAt` bất biến, `updatedAt == now`), `friendCodes`, cùng khối `$legacy`. **Chưa deploy** (xem Q1 trong spec T19).

## T29 · Hiện diện nhiều tab + công tắc online
Tạo mới:
- `frontend/src/online/logic/presence.js`: `PRESENCE`, `summarizePresence`, `onlineGate` (dùng `URLSearchParams.has('offline')`), `presenceLabel`.
- `frontend/src/online/transport/presenceService.js`: `start` đăng ký `onConnection`. Mỗi lần kết nối: tạo `connId` mới, gọi `onDisconnectSet(conn, null)` + `onDisconnectSet(lastSeen, ts)` **trước**, rồi mới `set(conn)`. `stop()` xóa conn, ghi `lastSeen`, huỷ onDisconnect và listener. Có thêm `setActivity` và `watch`.
- `frontend/src/online/hooks/useOnline.js`: cổng kiểm tra `guest`/`?offline`/`user_off` trước khi import bất cứ thứ gì, `kill_switch` sau khi đọc config. Gặp lỗi bất kỳ thì `console.warn` một dòng và chuyển sang chơi solo. Hook tự đồng bộ tên/avatar (`ensureProfile`) và `playing` (`setActivity`).

Sửa:
- `frontend/src/game/GameRoute.jsx`: thêm `useOnline({ uid, name, look, playing: true })`. `uid` chỉ được truyền khi `userInfo.wallet !== 'loading'` để hồ sơ công khai dùng tên thật trong `players/{uid}`. Thêm pill `harbor-online-pill` (vòng sửa: đã chuyển sang `.harbor-online-bar` ở góc dưới-trái) với các trạng thái `is-ready` / `is-off` / `is-connecting` / `is-error`; khách thấy link "Đăng nhập để chơi cùng bạn" → `/profile`.
- `frontend/src/game/game.css`: style pill, chấm trạng thái, nút Bạn bè và badge. Chỉ nối thêm ở cuối file, không đổi class cũ.
- `database.rules.json`: nhánh `online/presence/$uid`.

## T20 · Kết bạn
Tạo mới:
- `frontend/src/online/logic/friends.js`: `pairId`, `friendAction`, `pickLegacyFriends`, `sortFriends`, `MAX_PENDING_SENT`.
- `frontend/src/online/transport/friendsService.js`: `send` / `accept` / `decline` / `cancel` / `remove` / `block` / `unblock` / `watch` / `importLegacy`. Mỗi thao tác là một `update` nhiều đường dẫn. `watch` lọc `incoming` theo `blocks`. `importLegacy` bỏ qua người lỗi quyền đọc và không ghi vào nhánh `friends/` cũ.
- `frontend/src/online/hooks/useFriends.js`: ghép profile + presence cho từng bạn, huỷ đăng ký khi bạn bị xóa hoặc khi unmount.
- `frontend/src/components/online/FriendsPanel.jsx`: export mặc định `FriendsPanel`, gồm mã bạn + nút Sao chép, 4 tab, tìm kiếm debounce 400 ms, nút "Nhập bạn bè từ bản cũ". Export thêm `ProfileFriendsSection` cho `/profile`.
- `frontend/src/components/online/online.css`: style Sơn Mài & Giấy Dó, vùng chạm ≥ 44px, có focus-visible.

Sửa:
- `frontend/src/pages/ProfilePage.jsx`: `React.lazy` → `ProfileFriendsSection` (dưới thẻ hồ sơ, chỉ khi đã đăng nhập và có `playerData`). Giữ nguyên nút "Bạn bè & Minigame" và `.nav-badge`.
- `frontend/src/game/GameRoute.jsx`: nút HUD "Bạn bè" (chỉ hiện khi online ready, có badge số lời mời đến); `FriendsPanel` lazy dạng dialog; `friendsOpen` được tính vào `modalOpen`; Esc đóng panel.
- `database.rules.json`: nhánh `friendRequests`, `friendRequestsSent`, `friends`, `blocks`.

## Số đo (vòng đầu; số sau vòng sửa ở mục trên)
- **Chunk trang chủ** `index-*.js`: trước **80.95 kB** (gzip 26.11) → sau **81.39 kB** (gzip 26.26). Tăng **+0.54%**, dưới mức 1%. `index-*.css` không đổi (69.09 kB).
- Chunk mới, chỉ tải khi cần: `useOnline` 4.25 kB, `transport` 8.37 kB, `firebaseStore` 1.88 kB, `friends` 2.18 kB, `FriendsPanel` 12.76 kB + CSS 6.33 kB. `GameRoute` 206.41 → 208.16 kB.
- **Draw calls:** không đổi vì không sửa gì trong Canvas/Voyage, mọi UI là DOM. Builder **chưa đo** `?debug&tp=lang` vì quy tắc không cho mở preview/trình duyệt. QA cần đo và ghi số.

## Điểm QA / Reviewer cần soi kỹ
1. **Trình duyệt (T29 Ca 11, T20 Ca 15):** chưa kiểm. Cần chạy `/game3d?offline` và `/game3d` ở chế độ khách: không lỗi console, không có request tới `online/`. Với khách, `useOnline` dừng ngay ở cổng `guest`, không import transport. Kiểm thêm `/profile` khi đã đăng nhập (mục Bạn bè, nút sao chép mã), và trên `/game3d` mở/đóng panel rồi gõ vào ô tìm: nhân vật không được di chuyển (`input.jsx` đã bỏ qua phím khi focus ở `INPUT`, thêm `modalOpen`).
2. **Rules chưa deploy:** khi chạy thật, nếu rules đang chạy trên console không cho đọc/ghi `online/`, `useOnline` sẽ rơi vào `status: 'error'` (một dòng `console.warn`, pill chấm đỏ) và game vẫn chơi solo. SDK Firebase có thể tự in `FIREBASE WARNING` (mức warn, không phải error).
3. **Khác/mở rộng so với spec (không đổi chữ ký):**
   - `ensureProfile`: với hồ sơ đã có, trường `color`/`look` truyền `undefined` sẽ **giữ nguyên giá trị cũ**. Lý do: `/game3d` không có `color` (userInfo không chứa), còn `/profile` có; nếu không giữ thì hai trang ghi đè avatar của nhau mỗi lần mở.
   - `/profile` đổi tên: không gọi `updateName` riêng. `useOnline` theo dõi `name` và gọi `ensureProfile`, hàm này ghi lại `name` + `nameKey` khi tên đổi (cùng kết quả, chỉ một lần ghi). Tên không hợp lệ (< 2 ký tự sau khi làm sạch) giữ tên cũ trên hồ sơ online.
   - `accept` ném `Error('no_request')` nếu không còn lời mời. `accept` và `block` dọn lời mời ở cả hai chiều.
   - `searchByName` dùng `endAt: k + ''` (spec in `k+''` có lẽ do mất ký tự).
   - Memory/firebase store có thêm `dispose()` (spec yêu cầu ở firebaseStore; memory thêm cho đồng dạng).
4. **Rules cần Reviewer soi:** `profiles/$uid/friendCode` chấp nhận mã khi `root` **hoặc** `newData` gốc có `friendCodes/{code} == $uid`. `friends/$uid/$f` chỉ cho tạo khi `!data.exists()`, nên lần nhập lại không ghi đè `since`.
5. **`usePlayerLook()`** được gọi thêm một lần trong `GameRoute` (ngoài lần trong `Voyage`) để lấy `look` cho avatar công khai. RTDB SDK gộp chung listener cùng đường dẫn nên không tốn thêm băng thông.
6. Cùng một người mở `/profile` và `/game3d` ở 2 tab → 2 bản ghi kết nối, trạng thái gộp là `playing`. Chuyển trang trong SPA thì `GameRoute` unmount → `stop()` xóa conn ngay.

### QA (QA_REPORT)
PASS

## Tóm tắt kết quả kiểm thử (Pha 7 · T19, T29, T20 — Vòng kiểm lại sau sửa lỗi)
Toàn bộ 3 lỗi bố cục / vùng chạm HUD `/game3d` của vòng trước và yêu cầu dọn phiên online trước khi đăng xuất (`online/shutdown.js`) đã được sửa và kiểm chứng đạt:
- **Unit/integration test:** **52/52 PASS** (`0` fail; QA bổ sung 1 ca kiểm thử đầy đủ cho `online/shutdown.js` + tích hợp `presenceService` trước `signOut`).
- **Build & ngân sách bundle:** `npm --prefix frontend run build` **PASS (0 lỗi)**. Chunk trang chủ `index-tq7U-L4j.js`: **81.61 kB** (gzip `26.35 kB`), tăng **`+0.82%`** so với trước Pha 7 (`80.95 kB`) — đạt ngưỡng `<= 1%` của T19/T20 và `<= 20%` của kỹ năng web.
- **Hiệu năng 3D & hồi quy:** 5 vùng `?debug&tp=` đều **`< 90` draw calls** và không tăng so với baseline (`lang 66/67/72`, `doi-truc 64/65/70`, `hai-dang 68/70/76`, `cho-noi 72/74/78`, `dao-suong-mu 55/56/61`), 4 chu kỳ vào/ra `/game3d` không rò WebGL/AudioContext.
- **HUD `/game3d` trên 3 kích thước chuẩn (`1280×800`, `844×390`, `390×844`):** `.harbor-top-actions` trở về đúng 8 nút cũ; cụm `.harbor-online-bar` ở góc dưới-trái không chồng lấn với `.harbor-heading`, `.harbor-quest-pill`, `.harbor-ink` (ban đêm), joystick/phím, `.harbor-emotes` hay `.harbor-interact` (kể cả `FishingBar`), vùng chạm đạt **`44px`** ở cả trạng thái khách lẫn đã đăng nhập (`Trực tuyến` + `Bạn bè` có badge).

---

## 1. Kết quả từng lệnh kiểm thử

| Lệnh | Kết quả | Ghi chú |
|---|---|---|
| `node --test frontend/tests/` | **PASS (52/52)** | T19: 16, T29: 10, T20: 14, P7 hồi quy + biên + `shutdown.js`: 9 (QA thêm test `online/shutdown.js` vào `frontend/tests/P7-online-regression.test.mjs`), baseline: 3. Thời gian `386 ms`. |
| `npm --prefix frontend run build` | **PASS (0 lỗi)** | `748 modules`, `4.51s`. `index-tq7U-L4j.js`: **81.61 kB** (gzip `26.35 kB`, `+0.82%`), `index-sJxkt5gO.css`: `69.09 kB` (không đổi). Các chunk online tách lười: `shutdown-7ebEsCxH.js` `0.42 kB` (dùng chung 1 instance giữa `useOnline` và `import()` động ở `ProfilePage`), `firebaseStore` `1.88 kB`, `friends` `2.18 kB`, `useOnline` `4.41 kB`, `transport` `8.40 kB`, `FriendsPanel` `12.79 kB` + CSS `6.33 kB`. |
| `node scripts/verify-t02-registry.mjs` | **PASS** | 12 ô neo V1 hợp lệ, 7 lá bài cũ, 3 NPC công khai (`4` tổng). |
| `node scripts/verify-t04-terrain.mjs` | **PASS** | 12 ô neo V2 đứng được, Đồi Trúc 3 tầng (`1.20m → 2.68m → 4.62m`), Cầu Vòm thông thuyền (`2.93m`), rào Đảo Sương Mù đúng. |
| `node scripts/cards/build-deck.mjs` | **PASS** | 58 lá (`40` thường, `16` phép, `2` đặc biệt) khớp `deckCards.js` và ảnh WebP. |
| `node scripts/playtest-harbor.mjs` (`vite preview` + Chrome CDP `1280×800`, SwiftShader) | **Đạt toàn bộ kịch bản nghiệp vụ & 5 vùng** | Xác nhận GLB, emotes, Sổ cá, Đèn lồng, 4 chu kỳ vào/ra `/game3d` (`0` WebGL/AudioContext rò), 5 vùng `?debug&tp=` ngày/đêm/lễ hội `< 90` draw calls, 3 dấu mực đêm, đào kho báu, chèo thuyền/câu cá/đua thuyền, khóa/mở Đảo Sương Mù, Miếu Cổ, Lễ hội Hồi 4, Hộ chiếu PNG `1080×1350`, bàn phím & mobile. Assertion dòng 438 chỉ gặp cảnh báo hiệu năng driver SwiftShader (`GPU stall due to ReadPixels` khi chụp/đọc pixel) của Chrome headless — `0` lỗi ứng dụng/WebGL/Audio. |
| Kiểm thử trình duyệt Pha 7 (Chrome CDP trên `vite preview`) | **PASS** | Đã kiểm SEO/ảnh/mạng trên `/`, `/profile`, `/profile?login=1`, `/game3d?debug&tp=lang&offline`, điều hướng từ pill khách sang `/profile`, và đo rect + xem ảnh chụp HUD ở `1280×800`, `844×390`, `390×844` (kèm stress `360×640`). |

---

## 2. Số đo & vị trí đo

### 2.1 Hiệu năng & draw calls `/game3d` (Chrome headless SwiftShader, `1280×800`, DPR 1)
Toàn bộ 5 vùng đều **`< 90` draw calls** và giữ nguyên mức trước Pha 7:

| Vùng (`?debug&tp=`) | Tọa độ đo `(x, y, z)` | Draw calls (Ngày / Đêm / Lễ hội đêm) | Tam giác (Ngày / Đêm / Lễ hội đêm) | FPS SwiftShader (Ngày / Đêm / Lễ hội đêm) |
|---|---:|---:|---:|---:|
| `lang` | `(0.0, 0.74, 3.5)` | **66 / 67 / 72** (đỉnh `75`) | `136.950 / 137.150 / 150.878` | `4 / 10 / 7` |
| `doi-truc` | `(0.0, 1.20, -26.5)` | **64 / 65 / 70** | `132.090 / 132.290 / 145.442` | `8 / 7 / 6` |
| `hai-dang` | `(35.5, 0.78, 2.0)` | **68 / 70 / 76** | `111.320 / 111.522 / 124.718` | `10 / 8 / 8` |
| `cho-noi` | `(-1.5, 0.68, 30.5)` | **72 / 74 / 78** | `123.420 / 123.622 / 137.110` | `8 / 9 / 9` |
| `dao-suong-mu` | `(-40.5, 1.51, 4.0)` | **55 / 56 / 61** | `75.478 / 75.678 / 88.974` | `10 / 10 / 9` |

- Đo bổ sung `/game3d?debug&tp=lang&offline`: **66 draw calls**, `136.950` tam giác, `9 FPS` SwiftShader, `0` lỗi console/exception, `0` request tải `transport-*`/`firebaseStore-*`/`FriendsPanel-*`, `0` HTTP request và `0` WebSocket frame tới `online/`.

### 2.2 Kiểm thử Web, SEO & cô lập mạng (Chrome CDP trên `vite preview`)
- **Trang chủ `/`:** `title = "Vietverse | Văn hóa Việt thăng hoa"`, `1` thẻ `<h1>`, `13/13` ảnh `<img>` có `alt`, `overflowX = false`, `0` lỗi console/exception, `0` request tới `online/` hay bất kỳ chunk online nào (`useOnline`/`shutdown`/`transport`/`firebaseStore`/`FriendsPanel`).
- **Hồ sơ `/profile` (khách) & `/profile?login=1`:** `title = "Vietverse | Hồ Sơ Cá Nhân"`, `1` thẻ `<h1>`, `1/1` ảnh có `alt`, `overflowX = false`, `0` lỗi console/exception, `0` request tới `online/` hay chunk online.
- **Điều hướng từ pill khách trên `/game3d`:** `.harbor-online-pill.is-guest` có `href="/profile"`, `aria-label="Đăng nhập để chơi cùng bạn"`; bấm vào chuyển sang `/profile` (`Vietverse | Hồ Sơ Cá Nhân`) sạch, `0` lỗi console.
- **Dọn phiên online trước đăng xuất (Review #3):**
  - Kiểm tra bản build `frontend/dist/assets/`: `shutdown-7ebEsCxH.js` (`419 B`) là 1 chunk dùng chung giữa `useOnline-GuxyvN9S.js` và `import()` động trong `index-tq7U-L4j.js` (`ProfilePage`), bảo đảm cùng 1 `Set` trong module cache ESM.
  - Unit/integration test mới trong `frontend/tests/P7-online-regression.test.mjs` xác nhận: `shutdownOnline()` gọi `presence.stop()` + `store.dispose()` xóa `online/presence/{uid}/connections` và ghi `lastSeen` **trước** khi `auth` về `null`, không ném lỗi khi hook lỗi, thoát đúng hạn `timeoutMs`, và lần cleanup unmount sau `signOut` là no-op.

### 2.3 Số đo bố cục & vùng chạm HUD `/game3d` (sau vòng sửa)
Kiểm tra trực tiếp bằng `getBoundingClientRect()` và đối chiếu ảnh chụp màn hình trên cả 3 kích thước chuẩn ở trạng thái khách (ngày/đêm) và đã đăng nhập (`Trực tuyến` + `Bạn bè` có badge `3`, ban đêm + `FishingBar` mở trong `.harbor-interact`):

| Viewport | Thanh `.harbor-top-actions` | Cụm `.harbor-online-bar` (Khách) | Cụm `.harbor-online-bar` (Đã đăng nhập: `Trực tuyến` + `Bạn bè 3`) | Chiều cao vùng chạm | Kiểm tra chồng lấn |
|---|---|---|---|---:|---|
| Desktop `1280×800` | `8` nút gốc, `x: 338..1262, y: 18..62` (cách `.harbor-heading` `right: 227` ≥ `111px`) | `x: 18..236, y: 696..740` (`218×44px`, hiện chữ dài `"Đăng nhập để chơi cùng bạn"`) trên `.harbor-keys` (`y: 748..782`) | `x: 18..228, y: 696..740` (`108×44px` + `94×44px`) | **`44px`** | **0 chồng lấn** (cách `.harbor-ink` `542px`, cách `FishingBar` `744px`, cách `.harbor-emotes` `499px`). |
| Mobile ngang `844×390` | `8` nút gốc (2 hàng phải, `y: 10..106`, không đè `.harbor-quest-pill` `right: 428`) | `x: 18..149, y: 226..270` (`131×44px`, hiện chữ ngắn `"Chơi cùng bạn"`) trên joystick (`y: 278..372`) | `x: 18..228, y: 226..270` (`108×44px` + `94×44px`) | **`44px`** | **0 chồng lấn** liên quan `.harbor-online-bar` (cách `.harbor-quest-pill` `79px`, cách `.harbor-ink` `72px`, cách `FishingBar` `308px`, cách `.harbor-emotes` `418px`). |
| Mobile dọc `390×844` | `8` nút gốc cột phải (`x: 266..378, y: 10..316`), minimap về đúng vị trí `y: 324..484` | `x: 18..122, y: 680..724` (`104×44px`, `"Chơi cùng bạn"` gói 2 dòng gọn) trên joystick (`y: 732..826`) | `x: 18..115, y: 630..724` (xếp cột: `Trực tuyến` `97×44px` + `Bạn bè 3` `97×44px`) | **`44px`** | **0 chồng lấn** (cách `FishingBar` `x: 122..372` đúng `7px`, cách `.harbor-ink` `y: 84..154` `476px`). |

---

## 3. Ghi chú không chặn (cho Architect / Reviewer)
1. **Khác biệt nhỏ về vị trí mô tả trong spec:** `docs/specs/T29.md` dòng 75 ghi pill nằm *"cạnh liên kết Vietverse ở góc trên"*, nhưng để thỏa mãn `docs/specs/T29.md` mục 6 (*"Không đổi layout HUD hiện có"*) và tránh đè `.harbor-heading` / `.harbor-quest-pill` / `.harbor-minimap`, Builder đã đặt `.harbor-online-bar` ở góc dưới-trái trên phím/joystick (giữ nguyên class `.harbor-online-pill` và `.harbor-friends-trigger`). Architect nên cập nhật lại dòng mô tả vị trí trong `docs/specs/T29.md` cho khớp.
2. **Màn hình rất hẹp (`360×640` dọc, hẹp hơn chuẩn `390×844`):** khi vừa mở `FishingBar` (`64vw = 230px`) vừa hiển thị 2 nút online, mép trái `FishingBar` (`x: 112`) chạm mép phải `.harbor-online-bar` (`x: 115`) đúng `3px` ở viền (không che chữ hay vùng bấm).
3. **`database.rules.json`:** hợp lệ JSON và khớp spec T19/T29/T20; chưa deploy theo đúng quy ước chờ T27.

## 2026-12-03 07:13 (UTC+7) - T21..T32 - Pha 8 · Online · Chat & Nhiều Người Trong Thế Giới 3D (autopilot 4 agent)

- **Quy trinh:** Architect (spec) -> QA viet test -> Builder (claude) -> QA kiem thu: PASS -> Reviewer: PASS.
- **Deploy:** Deploy kenh preview `demo-react` thanh cong: https://vvss-b7a49--demo-react-g7duiaip.web.app/game3d

### Builder (HANDOFF)
# HANDOFF · Builder · Pha 8 · Vòng sửa lỗi QA (FAIL → sửa)

- **Phạm vi lô:** `T21..T32` (T21, T31, T22, T32). Vòng này **chỉ** sửa 3 lỗi trong `QA_REPORT.md`, không làm thêm việc khác. Mô tả từng task ở vòng đầu không đổi (xem LOG/QA_REPORT).
- **Test:** `node --test frontend/tests/` → **106/106 pass, 0 fail**. Không sửa test.
- **Build:** `npm --prefix frontend run build` → **PASS (0 lỗi)**.
- **Chunk trang chủ** `index-*.js`: **81.64 kB → 81.64 kB** (gzip 26.36 → 26.37), không đổi. `ChatPanel-*.js` 13.73 → 13.76 kB (lazy).
- **Draw call:** không đổi (chỉ sửa DOM/CSS). Kỳ vọng như QA đo: 5 vùng `?debug&tp=` 55–72, `&bots=7` +2.
- Đã chạy `graphify update .`.

---

## Lỗi 1 · T31 — `.vv-chat.is-open` vượt 40vh (mobile ngang) & đè minimap (mobile dọc) — Skill: web
- **Sửa:** `frontend/src/components/online/online.css`
  - `.vv-chat.is-open`: `min-height: 180px` → `min(180px, 40vh)` / `min(180px, 40dvh)` (desktop 800px cao vẫn 180px như cũ).
  - `@media (max-width: 620px)`: `min-height: 160px` → `min(160px, 40dvh)`.
  - Mới `@media (max-width: 620px) and (orientation: portrait)`: `.vv-chat { width: min(244px, 70vw, calc(100vw - 144px)) }` → ở 390px mép phải 18+244 = 262 < 266 (minimap).
  - Mới `@media (max-height: 440px) and (orientation: landscape)`: `.vv-chat.is-open` tách khỏi cột (`position: absolute; left: calc(100% + 12px); bottom: 0; width: min(300px, 40vw); min-height: 0; max-height: 40dvh`).
- **Lý do chọn cách này (khác gợi ý QA):** ở 844×390 đáy chat thu gọn nằm ở y≈218 (trên cụm Trực tuyến + joystick), quest pill kết thúc ở y≈147 → nếu vẫn mọc lên trên trong cột thì chỉ còn ~65px, không dùng được. Nên panel mở được đặt sang phải cột `.harbor-controls`, neo đáy (y≈216..372, cao ≤156px = 40%), không chạm heading/quest pill/joystick.

## Lỗi 2 · T32 — `.harbor-room-debug` đè hàng nút TP của `DebugOverlay` — Skill: game
- **Sửa:** `frontend/src/game/ui/DebugOverlay.jsx` (thêm prop tuỳ chọn `roomLine = null`, render `<p className="harbor-room-debug">` ở cuối `<aside data-debug-overlay>`; tương thích ngược, export không đổi), `frontend/src/game/GameRoute.jsx` (bỏ `<p>` tách rời, truyền chuỗi qua `roomLine`, nội dung giữ nguyên: `Phòng: kp-N · X người · chủ phòng: tên` / `Phòng: ngoại tuyến` + ` · N bot`), `frontend/src/game/game.css` (`.harbor-room-debug` thành dòng trong luồng: bỏ `position/top/left/transform/nền/viền`, thêm `border-top` phân cách).
- Dòng phòng vẫn hiện khi bấm "Gọn" (nằm ngoài khối thu gọn). Vẫn chỉ hiện khi `?debug`.

## Lỗi 3 · T31 — Phím `Enter` không chặn modal `<dialog open>` / `.vv-modal-backdrop` — Skill: web
- **Sửa:** `frontend/src/components/online/ChatPanel.jsx`: điều kiện chặn thành `document.querySelector('[role="dialog"], dialog[open], .vv-modal-backdrop')`.

---

## QA / Reviewer cần soi
1. Mobile ngang 844×390: panel chat mở ở bên phải cột (x≈ bề rộng cụm Trực tuyến + 30px). Kiểm không chạm `.harbor-interact` (giữa-dưới, chỉ hiện khi gần NPC) và `.harbor-emotes` (phải-dưới). Bề rộng `min(300px, 40vw)` = 300px ở 844px; nếu cụm Trực tuyến rộng > ~250px có thể chạm emotes — cần đo thực tế.
2. Mobile dọc 390×844: chat (thu gọn & mở) rộng 244px; xác nhận tab/ô nhập vẫn đủ chỗ.
3. `?debug&bots=7`: `.harbor-room-debug` giờ là con của `[data-debug-overlay]` — script playtest nào tìm selector `.harbor-room-debug` vẫn thấy; chiều cao overlay tăng ~22px.
4. Ghi chú không chặn của QA (`toNonIndexed()` chưa dispose trong `RemotePlayers.jsx`, `readRooms` với `preferRoomIds`) **chưa sửa** vì không thuộc danh sách lỗi FAIL.

### QA (QA_REPORT)
PASS

# QA Report · Pha 8 · Online · Chat & Nhiều Người Trong Thế Giới 3D (`T21`, `T31`, `T22`, `T32`)

- **Chế độ:** `MODE: VERIFY` (vòng tái kiểm thử sau khi Builder sửa 3 lỗi FAIL của vòng 1)
- **Kết luận:** **PASS** — Cả 3 lỗi vòng 1 đã được sửa triệt để và xác nhận trên trình duyệt Chrome 158 headless CDP (`vite preview`):
  1. **Lỗi 1 · T31 (đã sửa):** `.vv-chat.is-open` giữ đúng trần `≤ 40%` chiều cao ở cả 3 kích thước mục tiêu (`1280×800`, `390×844`, `844×390`), **0 chồng lấn** trên mobile dọc `390×844` (chừa khoảng hở `4 px` trước `.harbor-minimap`, chiều rộng `244 px`, ô nhập `168 px`) và **0 chồng lấn** trên mobile ngang cảm ứng `844×390` (panel neo đáy bên phải cột `.harbor-controls`, không chạm `.harbor-heading`, `.harbor-quest-pill`, `.harbor-stick`, `.harbor-online-bar`, `.harbor-minimap`, `.harbor-emotes`, lẫn `.harbor-interact` kể cả nút NPC và `FishingBar`).
  2. **Lỗi 2 · T32 (đã sửa):** `.harbor-room-debug` nằm trong luồng bên trong `[data-debug-overlay]` trên cả 5 vùng `?debug&tp=<vùng>&bots=7`, **0 chồng lấn** với hàng nút TP, vẫn hiển thị khi bấm `"Gọn"`, và không xuất hiện khi thiếu `?debug`.
  3. **Lỗi 3 · T31 (đã sửa):** `ChatPanel.jsx:173` kiểm tra `[role="dialog"], dialog[open], .vv-modal-backdrop`, khớp đầy đủ mọi modal hiện có trong `/game3d` (`Bộ bài & Địa đồ`, `Kho báu`, `Sổ cá`, `Hộ chiếu`, `Sạp`, `Thử thách`, `Dập triện`, `Bạn bè`) và tắt sạch khi đóng modal.
- **Test hồi quy bổ sung:** Đã thêm 2 test tĩnh vào `frontend/tests/T31-chat-view.test.mjs` và `frontend/tests/T32-remote-bots.test.mjs` để khóa 3 bản sửa trên (tổng **108/108 pass**).

---

## 1. Kết quả từng lệnh kiểm thử

| Lệnh | Kết quả | Ghi chú |
|---|---|---|
| `node --test frontend/tests/` | **PASS (108/108, 0 fail)** | 21 suites, `416.8 ms`. Gồm 106 test trước đó + 2 test hồi quy UI cho T31 & T32. |
| `npm --prefix frontend run build` | **PASS (0 lỗi)** | `764 modules`, `3.21 s`. Chunk trang chủ `index-DPR-ay_D.js`: **`81.64 kB`** (gzip `26.37 kB`, file `83.927 B`) — so với Pha 7 (`81.61 kB`) tăng **`+0.04%`** (`<< 20%`). `index-sJxkt5gO.css`: `69.09 kB` (không đổi). `ChatPanel-BfFXHVjk.js`: `13.76 kB` (lazy), `online-kCoHmlgl.css`: `13.67 kB` (lazy), `transport-BElRZbZ8.js`: `19.27 kB` (lazy). Kiểm tra nội dung `index-DPR-ay_D.js`: không rò `BANNED_EXACT`, `vv-chat`, `harbor-remote-label`, `DECK_CARDS`, `rooms_full`. |
| `node scripts/verify-t02-registry.mjs` | **PASS** | 12 ô neo V1 walkable & cách nhau ≥ 3 m, 7 lá bài cũ, 3 NPC công khai (4 tổng). |
| `node scripts/verify-t04-terrain.mjs` | **PASS** | 12 ô neo V2 walkable, Đồi Trúc 3 tầng (`1.20 m → 2.68 m → 4.62 m`), gầm Cầu Vòm `2.93 m`, đường thuyền thông, rào Đảo Sương Mù đúng. |
| `node scripts/cards/build-deck.mjs` | **PASS** | 58 lá (`40` thường, `16` phép, `2` đặc biệt), `git diff` trên `deckCards.js` rỗng. |
| `node scripts/playtest-harbor.mjs http://127.0.0.1:5195 9338` | **Đạt toàn bộ kịch bản & 5 vùng** | 4 vòng thoát/vào `/game3d` (`liveGL=0`, `activeAudio=0`), 5 vùng ngày/đêm/lễ hội `< 90` draw calls (`lang 66/67/72`, `doi-truc 64/65/70`, `hai-dang 68/70/76`, `cho-noi 72/74/78`, `dao-suong-mu 55/56/61`), 3 dấu mực đêm, đào kho báu, chèo/câu cá, Đảo Sương Mù, Lễ hội Hồi 4, Hộ chiếu PNG `1080×1350`, bàn phím & mobile. Chỉ gặp 4 thông báo driver SwiftShader `GPU stall due to ReadPixels` ở cuối — `0` lỗi ứng dụng / WebGL / Audio. |
| Kiểm thử trình duyệt Pha 8 (Chrome `158.0.8127.107` headless CDP trên `vite preview`) | **PASS** | Xác nhận 5 vùng + `bots=7`, `.harbor-room-debug` không đè nút TP (cả mở & `"Gọn"`), 3 vòng SPA không rò GPU buffer, gõ `wasd` trong ô chat, chặn `Enter` trên toàn bộ modal `<dialog open>` / `.vv-modal-backdrop`, SEO/ảnh/cô lập mạng, và bố cục HUD đa kích thước. |

---

## 2. Số đo & vị trí đo

### 2.1 Draw calls, tam giác, FPS, chuyển động bot & kiểm tra `.harbor-room-debug` ở 5 vùng (`T32`)
Đo trên Chrome headless SwiftShader (`1280×800`, DPR 1), lấy đỉnh 4 mẫu cách nhau `400 ms`:

| Vùng (`?debug&tp=`) | Tọa độ đo `(x, y, z)` | Không bot: Calls / Tris / FPS | `&bots=7`: Calls / Tris / FPS | Chênh Calls | Nhãn `Lữ khách 1..7` | `.harbor-room-debug` trong overlay & `"Gọn"` |
|---|---:|---:|---:|---:|---|---|
| `lang` | `(0.0, 0.74, 3.5)` | **66** / `136.950` / `8` | **68** / `138.938` / `6` | **+2** (`≤ +3`) | `7/7` hiện, `7/7` đi | Trong `[data-debug-overlay]` (`y=110.8, h=20.5`), **0 đè TP**, hiện khi `"Gọn"` |
| `doi-truc` | `(0.0, 1.20, -26.5)` | **64** / `132.090` / `7` | **66** / `134.078` / `7` | **+2** (`≤ +3`) | `7/7` hiện, `7/7` đi | Trong `[data-debug-overlay]` (`y=110.8, h=20.5`), **0 đè TP**, hiện khi `"Gọn"` |
| `hai-dang` | `(35.5, 0.78, 2.0)` | **68** / `111.320` / `8` | **70** / `113.308` / `8` | **+2** (`≤ +3`) | `7/7` hiện, `7/7` đi | Trong `[data-debug-overlay]` (`y=110.8, h=20.5`), **0 đè TP**, hiện khi `"Gọn"` |
| `cho-noi` | `(-1.5, 0.68, 30.5)` | **72** / `123.420` / `6` | **74** / `125.408` / `8` | **+2** (`≤ +3`) | `7/7` hiện, `7/7` đi | Trong `[data-debug-overlay]` (`y=110.8, h=20.5`), **0 đè TP**, hiện khi `"Gọn"` |
| `dao-suong-mu` | `(-40.5, 1.51, 4.0)` | **55** / `75.478` / `10` | **57** / `77.466` / `9` | **+2** (`≤ +3`) | `7/7` hiện, `7/7` đi | Trong `[data-debug-overlay]` (`y=110.8, h=20.5`), **0 đè TP**, hiện khi `"Gọn"` |

- **Ngân sách draw call:** Mọi vùng `< 90` (cao nhất `74/90` tại `cho-noi`), chênh cố định **`+2`** (`≤ +3`).
- **Cổng `?debug`:** `/game3d?bots=7` (không có `debug`) → `hasDebug=false`, `hasRoomDebug=false`, `hasRemoteLabels=false`. `/game3d?debug&tp=lang` (không bot, ngoại tuyến) → `hasDebug=true`, `hasRoomDebug=false`.
- **Ẩn khi ra xa:** Đứng ở `lang` (`bots=7`, `7` nhãn hiện) → bấm nút TP `dao-suong-mu` (`> 40 m`) → nhãn hiện giảm còn **`0`**, draw calls hạ xuống **`57`**.

### 2.2 Vòng đời WebGL / Audio & bộ nhớ GPU (`T32` Ca 9)
- 3 vòng SPA `/game3d?debug&tp=lang&bots=7` → bấm `← Vietverse` về `/` → `history.back()`:
  - Cả 3 vòng: `liveGL` chuyển `1 → 0 → 1`, `activeAudio = 0`, **`0` lỗi console / WebGL / Audio / exception**.
  - Buffer WebGL tạo mỗi phiên cố định **`+336`** (`336 → 672 → 1008`) và `deleteBuffer` tường minh **`+202`** mỗi lần rời cảnh (`202 → 404 → 606`).
- So sánh `?debug&tp=lang` (`325` tạo / `191` xóa) vs `?debug&tp=lang&bots=7` (`336` tạo / `202` xóa): chênh **`+11` tạo / `+11` xóa** → giải phóng **100% (`11/11`)** GPU buffer của `RemotePlayers`.

### 2.3 Kiểm thử Web, SEO, ảnh & cô lập mạng (`Skill: web`)
- `/`: `title = "Vietverse | Văn hóa Việt thăng hoa"`, `1` `<h1>`, `13/13` ảnh có `alt`, `overflowX = false`, `0` lỗi console, `0` chunk online.
- `/explore`: `title = "Vietverse | Khám Phá"`, `2/2` ảnh có `alt`, `overflowX = false`, `0` lỗi console, `0` chunk online.
- `/profile`: `title = "Vietverse | Hồ Sơ Cá Nhân"`, `1` `<h1>`, `1/1` ảnh có `alt`, `overflowX = false`, `0` lỗi console, `0` chunk online.
- `/game3d?offline`: `title = "Bến Vạn Sắc · Vietverse"`, `1` `<h1>`, `1/1` ảnh có `alt`, `hasChat = false`, `hasRemoteLabels = false`, `0` request `/online/`, `0` chunk `ChatPanel`/`FriendsPanel`/`transport`/`firebaseStore`/`online-*.css`, `0` lỗi console.

### 2.4 Bàn phím `WASD`, chặn `Enter` trên modal & bố cục HUD (`T31`)
- **Gõ `WASD` khi focus `#vv-chat-input` (`/game3d?debug&tp=lang`):** nhận đúng `"wasd n"`, dịch chuyển **`0.0000 m`**, ánh sáng giữ nguyên; bỏ focus và giữ `D` `600 ms` → đi **`0.5604 m`**; draw calls tại `lang` giữ mức baseline `65–66` (DOM chat không thêm draw call WebGL).
- **Chặn phím `Enter` trên modal (`ChatPanel.jsx:173`):** Kiểm trực tiếp trên `/game3d` với bộ chọn `[role="dialog"], dialog[open], .vv-modal-backdrop`:
  - `Bộ bài & Địa đồ` → khớp `DIV.vv-modal-backdrop[role="dialog"]`, đóng bằng `Esc` sạch.
  - `Kho báu` → khớp `DIALOG[open].harbor-treasure-dialog`, đóng bằng `Esc` sạch.
  - `Sổ cá` → khớp `DIALOG[open].harbor-activity-dialog`, đóng bằng `Esc` sạch.
  - `Hộ chiếu` → khớp `DIALOG[open].vv-passport-dialog`, đóng bằng `Esc` sạch.
- **Đo bố cục HUD (kèm `.harbor-online-bar` đã đăng nhập gồm `Trực tuyến` + `Bạn bè` có badge `3`, và `.harbor-interact` hiện):**

| Viewport | Trạng thái chat | Rect `.vv-chat` (`x, y, w×h`) | % cao | Chồng lấn HUD | Chi tiết nội dung bên trong |
|---|---|---|---:|---|---|
| Desktop `1280×800` | Thu gọn | `(18, 643.9, 340×44)` | `5.5%` | **0 chồng lấn** | — |
| Desktop `1280×800` | Mở (0 / 20 tin) | `(18, 507.9, 340×180)` / `(18, 367.9, 340×320)` | `22.5%` / `40.0%` | **0 chồng lấn** | 2 tab đủ chữ, ô nhập `264 px`, `listH` `76–216 px` |
| Mobile dọc `390×844` (touch) | Thu gọn | `(18, 578, 244×44)` (`≤ 44 px`, `≤ 70vw`) | `5.2%` | **0 chồng lấn** | Trên `.harbor-stick` (`y=732`) |
| Mobile dọc `390×844` (touch) | Mở (0 / 20 tin) | `(18, 462, 244×160)` / `(18, 284.4, 244×337.6)` | `19.0%` / `40.0%` | **0 chồng lấn** | Mép phải `262 < 266` (`.harbor-minimap`), ô nhập `168 px`, nút Gửi `56×44`, Đóng `44×44`, `listH` `56–233.6 px`, không tràn ngang |
| Mobile ngang `844×390` (touch) | Thu gọn | `(18, 174, 340×44)` | `11.3%` | **0 chồng lấn** | Trên `.harbor-online-bar` + `.harbor-stick` |
| Mobile ngang `844×390` (touch) | Mở (0 / 20 tin) | `(240.3, 232, 300×140)` / `(240.3, 216, 300×156)` | `35.9%` / `40.0%` | **0 chồng lấn** | Mép phải `540.3` cách `.harbor-emotes` (`646`) `105.7 px`, cách nút NPC (`650.1`) `109.8 px`, cách cả `FishingBar` (`569.5`) `29.2 px`, cách `.harbor-minimap` (`680`) `139.7 px`; ô nhập `224 px`, `listH` `36–52 px` |
| Android ngang `740×360` (touch) | Mở (20 tin) | `(240.3, 198, 296×144)` | `40.0%` | **0 chồng lấn** | Mép phải `536.3 < 542` (`.harbor-emotes`), `listH = 40 px`, ô nhập `220 px` |

---

## 3. Ghi chú không chặn (cho Reviewer / cải thiện sau)
1. **Viewport biên rất hẹp / phi-cảm-ứng khi mở chat ở `max-height: 440px`:**
   - Trên màn hình điện thoại ngang nhỏ `667×375` (iPhone SE ngang, touch), khi mở chat (`x = 240.3..507.1`) mép phải chạm `38.1 × 36 px` vào nút đầu tiên của `.harbor-emotes` (`x = 469..655`).
   - Trên cửa sổ desktop không cảm ứng bị kéo thấp xuống `844×390` (nhiều chuột nên `.harbor-keys` rộng `379.6 px` vẫn hiện), quy tắc `@media (max-height: 440px) and (orientation: landscape)` đặt `.vv-chat.is-open` ở `left: calc(100% + 12px)` (`x = 409.6..709.6`) sẽ đè lên `.harbor-emotes` và mép `.harbor-minimap`. Có thể siết media query thêm `and (any-pointer: coarse)` và giới hạn `width` theo không gian còn lại ở vòng đánh bóng sau.
2. **Tab `Bạn bè` có chấm chưa đọc trên mobile dọc `390×844`:** Khi bề rộng `.vv-chat` là `244 px`, tab `Bạn bè` có `clientW = 66` vs `scrollW = 77` (chữ `Bạn bè` vẫn đọc rõ, nhưng `.vv-chat-dot` có thể bị cắt nhẹ ở mép phải nếu tên vùng quá dài).
3. **Ghi chú giữ lại từ vòng 1 (ngoài phạm vi sửa lỗi vòng này):**
   - `database.rules.json` đã kiểm JSON + cấu trúc tĩnh; kiểm tra emulator đầy đủ sẽ chạy ở `T27`.
   - `RemotePlayers.jsx:60`: `hull.toNonIndexed()` / `prow.toNonIndexed()` tạo 2 `BufferGeometry` trung gian trên CPU chưa gọi `.dispose()` (đã xác nhận 0 rò bộ nhớ GPU `11/11`).
   - `roomService.js:85-96` (`readRooms`): dừng sau phòng rỗng đầu tiên đúng spec `T22`; khi làm `T33` cần đọc thêm các phòng trong `preferRoomIds`.

## 2026-12-03 08:21 (UTC+7) - T23..T24 - Pha 9 · Online · Lập Đội & Thử Thách Hợp Tác (autopilot 4 agent)

- **Quy trinh:** Architect (spec) -> QA viet test -> Builder (claude) -> QA kiem thu: PASS -> Reviewer: PASS.
- **Deploy:** Deploy kenh preview `demo-react` thanh cong: https://vvss-b7a49--demo-react-g7duiaip.web.app/game3d

### Builder (HANDOFF)
# HANDOFF · Pha 9 · Online · Lập Đội & Thử Thách Hợp Tác

- **Phạm vi lô:** `T23`, `T33`, `T24` (theo thứ tự BATCH_PLAN)
- **Test:** `node --test frontend/tests/` → **148/148 pass**, 0 fail (gồm 3 test hồi quy QA mới `Ca 13b`, `Ca 2b`, `Ca 5b`). Không sửa test của QA.
- **Build:** `npm --prefix frontend run build` → **PASS (0 lỗi)**, 771 modules.
  - Chunk trang chủ `index-DJ35l2Mo.js`: **81.75 kB** (gzip 26.42 kB) — không đổi so với vòng 1 (sửa lỗi chỉ chạm chunk lười / CSS game). `HomePage`/`App` không import `online/`.

---

## Vòng sửa lỗi 1 (theo `QA_REPORT.md` + `REVIEW.md` FAIL) — chỉ sửa 4 lỗi CHẶN
| Lỗi | Skill | File | Sửa |
|---|---|---|---|
| 1 · rules dùng `.numChildren()` | web | `database.rules.json:352` | `online/teams/$team/.write`: tạo đội đòi `slots/0 == auth.uid` và `slots/1..3` không tồn tại; người cuối xóa đội đòi `members/<uid>` tồn tại và mỗi `slots/0..3` hoặc không tồn tại hoặc bằng `auth.uid`. Không còn `numChildren`. |
| 2 · `readRooms` bỏ qua `preferRoomIds` | game | `online/transport/roomService.js` (`readRooms`, `claimSeat`) | `readRooms(preferRoomIds)` đọc bổ sung mọi id hợp lệ `kp-1..kp-<maxRooms>` trong `preferRoomIds` chưa có trong `rooms` (áp cho cả join thường và nối lại `preferRoomIds: [roomId]`). |
| 3 · `unread` kênh đội cũ bị kẹt | game | `online/logic/chatView.js` (`case 'team'`) | Khi rời/đổi đội: xóa `unread`, `lastSeenAt`, `latestAt` của `team:<teamId cũ>` (sao chép object, không mutate state). |
| 4a · chat chồng `.harbor-interact` ở 844×390 | web | `game/game.css` (media landscape ≤440px), `components/online/online.css` | `.harbor-online-bar` không xuống dòng, nút gọn (`padding 6px 8px`, `11px`); `.vv-chat.is-open` neo `left: calc(100% + 8px)`, `width: min(230px, 34vw)` → mép phải ước tính ≈ 500–520 px. |
| 4b · tab Đội cắt badge, chấm bị bóp | web | `online.css` | `.vv-chat-dot { flex: none }`; `.vv-chat-tab { flex: 0 0 auto }`, chỉ tab đầu `flex: 0 1 auto; min-width: 0` + nhãn ellipsis; badge `flex: none`; màn hẹp giảm `gap/padding/font`. |
| 4c · toast mời đội nằm sau modal | web | `game.css` `.harbor-toast` | `z-index: 70` (> `.vv-friends-backdrop` 60). |

**Không xử lý (mục NÊN SỬA / GỢI Ý của Reviewer):** đối soát `onlineReceipts` trước `grantOnlineReward`, `accept()` song song chiếm 2 ghế, lọc lời mời hết hạn lúc render, `L.handled` reset, double-click "Mời vào đội" — theo quy tắc vòng sửa chỉ sửa lỗi chặn; để Architect xếp task sau.

**QA cần đo lại (Builder không mở trình duyệt):**
- 844×390 đủ 3 nút (`Trực tuyến`, `Bạn bè 3`, `Đội 4/4 2`) + chat mở + `.harbor-interact`: mép phải `.vv-chat.is-open` phải < 530 px. Bề rộng cột phụ thuộc bề rộng thực của `.harbor-online-bar` (ước ~260 px, chưa đo); nếu vẫn chạm, cần thu thêm nhãn nút.
- 390×844 và 844×390: tab `Bạn bè` thấy chấm đỏ 8×8, tab `Đội 2` thấy đủ badge, tab `Vùng · …` co ellipsis.
- Bảng Bạn bè mở → bấm "Mời vào đội" → toast hiện trên nền mờ.
  - Chunk lười mới/đổi: `TeamPanel` 6.85 kB, `teams` 9.77 kB (logic đội + coop dùng chung), `transport` 25.80 kB, `ChatPanel` 14.86 kB, `GameRoute` 230.20 kB.

---

## T23 · Lập đội (Skill: web — `vietverse-web`)
**Tóm tắt:** Tạo/mời/nhận/từ chối/rời/mời ra; chuyển đội trưởng theo `j` nhỏ nhất (hòa thì uid nhỏ hơn); tối đa 4 ghế, chiếm ghế bằng transaction; lời mời hết hạn sau 5 phút; `watchMine` tự dọn `teamOf` khi mình không còn trong đội; `watchInbox` lọc lời mời hết hạn (và tự xóa chúng khỏi hộp thư của mình).

**File:**
- Tạo: `frontend/src/online/logic/teams.js`, `frontend/src/online/transport/teamService.js`, `frontend/src/online/hooks/useTeam.js`, `frontend/src/components/online/TeamPanel.jsx`.
- Sửa: `frontend/src/online/config.js` (`TEAM_MAX`, `TEAM_INVITE_TTL_MS`, path builder `team/teamSlots/teamMembers/teamInvite/teamOf/teamInbox` + path cho T33/T24), `frontend/src/online/transport/index.js` (`teams`, `coop`), `frontend/src/components/online/online.css` (khối `.vv-team*`), `frontend/src/game/GameRoute.jsx` (nút HUD **Đội** cạnh **Bạn bè**, badge lời mời, `TeamPanel` nạp lười, tính vào `modalOpen`, ESC đóng, `onInviteTeam` cho `FriendsPanel`), `database.rules.json` (`online/teams`, `online/teamOf`, `online/teamInbox`).

## T33 · Chat đội + chấm minimap + vào chung phòng (Skill: game — `vietverse-game3d`)
**Tóm tắt:** `chatService.sendTeam/watchTeam` (kiểm thành viên trước khi gửi/gắn listener → `not_member`; dùng chung limiter và `chatMeta` với kênh vùng/DM). `teamService.setMyRoom` (no-op khi không có đội / đã bị mời ra). `teammateDots`, `teammateRooms`, `teamRoster` thêm `room`. `useRoom` nhận `preferRoomIds` + `teamId`, gọi `teams.setMyRoom(roomId|null)` khi phòng/đội đổi và khi rời. `MinimapHud` nhận `teammatesRef`, vẽ chấm `#8E191B` viền `#FAF7F0` bán kính 4 px + chữ cái đầu trong **vòng rAF sẵn có** (chỉ vẽ lại khi tham chiếu mảng đổi). `ChatPanel` có tab **Đội** khi có đội (kênh `team:<teamId>`). GameRoute tính `teammateDots` mỗi 250 ms (ngoài useFrame), chỉ thay mảng khi vị trí đổi ≥ 0.2 m.

**File sửa:** `online/transport/chatService.js`, `online/transport/teamService.js`, `online/logic/teams.js`, `online/hooks/useRoom.js`, `components/online/ChatPanel.jsx`, `game/ui/MinimapHud.jsx`, `game/GameRoute.jsx`, `database.rules.json` (`online/chat/team/$team`, `members/$m/room`).
**Ngoài danh sách phạm vi (bắt buộc để tab Đội chạy):** `online/logic/chatView.js` (thêm trường `teamId`, action `'team'`, `activeChannel` trả `team:<id>`; tương thích ngược, test T31 xanh) và `online/hooks/useChat.js` (đăng ký `watchTeam`, gửi `sendTeam`). Spec T33 nói "đã có khóa team" nhưng reducer cũ chưa có kênh team.

## T24 · Hai thử thách hợp tác (Skill: game — `vietverse-game3d`)
**Tóm tắt:** Logic thuần `coop.js` (`COOP_CHALLENGES`, `coopSiteNear`, `coopAvailable`, `evaluateCoop`, `dayKey` UTC+7, `coopClaimId`, thêm `COOP_SITE_LIST`/`coopLitMask`/`COOP_BY_ID`). `coopService` (`activate`, `watch`, `commitResult` transaction có cooldown 60 s, `claim` transaction 1 lần/ngày/thử thách → `null` nếu đã nhận, `listClaims`). `applyOnlineReward` (thuần, export có tên) + `grantOnlineReward` (runTransaction `players/{uid}`, receipt `onlineReceipts[claimId]`, notice "Thưởng đồng đội"). `CoopSites.jsx`: 1 `InstancedMesh` vòng (5 site, son nhạt ↔ vàng đồng `#9C7A3C`, chỉ hiện khi có đội và đang trong phòng) + 1 mesh gộp Rương Đồng Tâm (đổi geometry đóng/mở, không đổi số draw call), dispose đầy đủ, không castShadow, không cấp phát trong useFrame. Voyage: khi có đội & đủ người cùng phòng tại đúng site → nearAction `coop` (phím **E**: "Thắp cùng đội · trụ …" / "Mở cùng đội · Rương Đồng Tâm"), và **ẩn hành động solo F của đúng trụ đó** (trạng thái T10 không bị ghi). GameRoute: hook nội bộ `useCoopChallenges` (watch → evaluate 500 ms → commitResult → claim → grantOnlineReward, HUD "Còn 7 s · 2/3 trụ" trong khung `.harbor-interact`), đối soát biên nhận coop 7 ngày gần nhất khi online sẵn sàng.

**File:**
- Tạo: `frontend/src/online/logic/coop.js`, `frontend/src/online/transport/coopService.js`, `frontend/src/game/world/CoopSites.jsx`.
- Sửa: `online/transport/index.js`, `game/world/Voyage.jsx` (prop `coopRef`, gắn `<CoopSites>`), `game/GameRoute.jsx`, `game/progress/useHarborProgress.js` (`applyOnlineReward`, `grantOnlineReward`; thêm đuôi `.js` cho import tương đối), `database.rules.json` (`online/coop`, `online/rewardClaims`).
- **Ngoài danh sách phạm vi (QA đã yêu cầu trong QA_REPORT để Node import được):** `game/content/chapters.js`, `game/content/fishing.js` — chỉ thêm đuôi `.js` vào import tương đối.
- `COOP_CHEST` giữ nguyên `(-6, 8)`: walkable, `regionAt = 'lang'` (test Ca 1 xanh); cách NPC v2 gần nhất > 4 m, Trống Đồng `(0,-2)` ~11.7 m, Sạp `(8.8,-8.6)` > 20 m.

---

## Số đo dự kiến (Builder không mở trình duyệt — QA đo)
- Baseline LOG: `tp=lang` 66–70 draw calls, `tp=doi-truc` < 90.
- T33: minimap là Canvas 2D → **+0 draw call**.
- T24: rương luôn hiển thị → **+1** khi rương trong khung nhìn (lang; có thể cả doi-truc vì far=120); vòng sáng **+1** chỉ khi đang có đội và đã vào phòng. Tối đa **+2** → dự kiến `lang` ≤ 72, `doi-truc` ≤ baseline+2, đều < 90.
- Không có đội: hành vi minimap, phím F tại Trụ Đèn Đá và câu đố T10 giữ nguyên (test hồi quy P9 xanh).

## Điểm QA & Reviewer cần soi kỹ / chưa chắc chắn
1. **Rules chưa chạy trên emulator** (chỉ kiểm tĩnh). Cần soi: `teams/$team/.write` (tạo + người cuối xóa cả đội), `leader/.write` (chuyển giao khi leader rời), `slots/$slot` (chiếm ghế bằng invite `at > now - 300000`), `members/$m` (kiểm `slots/<slot> == $m`, `j` không đổi sau khi tạo), `teamOf` (dựa `newData.parent().parent()`), `rewardClaims` `.validate` theo `kind`. `kind` hiện chỉ cho `coop` (`/^(coop)$/`) — T25 cần mở thêm `match`.
2. **Gian lận chấp nhận** (theo spec): `day` trong biên nhận do client tự đặt, rules không đối chiếu với `now` → client sửa mã có thể nhận nhiều lần/ngày. `acts` cũ không tự dọn (rules cho phép xóa act > 60 s nhưng code chưa dọn).
3. **`evaluateCoop`**: `participants` gồm **mọi** uid trong đội có act hợp lệ (kể cả 2 người cùng một trụ), không chỉ 1 người/site — để ai góp sức đều nhận thưởng. Test xanh với cả hai cách hiểu; nếu Architect muốn đúng 1 người/site cần sửa.
4. **`watchTeam` là async** (trả Promise của hàm hủy) vì test Ca 3 yêu cầu `reject not_member`; spec ghi kiểu trả về `() => void`. `useChat` đã xử lý Promise.
5. **Vào phòng chờ biết đội**: `useRoom` chỉ `join` khi `useTeam.ready` hoặc sau 2.5 s, để `preferRoomIds` có dữ liệu. Phòng vào chậm hơn tối đa 2.5 s nếu RTDB chậm.
6. **`onInviteTeam` trong GameRoute tự `create` đội nếu chưa có** rồi mới `invite` (spec chỉ ghi `teams.invite(uid)`); lỗi hiển thị qua toast.
7. `TeamPanel` nhận `friends` tùy chọn; nếu không truyền, panel tự gọi `useFriends(online)` để lấy bạn đang trực tuyến (GameRoute không truyền). Khi panel mở có thêm 2 listener `useTeam` trùng với GameRoute (nhỏ, hủy khi đóng).
8. `teamService.leave` khi đội còn người: một `update` xóa `members/me`, `slots/k`, `teamOf/me` và đặt `leader = nextLeader` nếu mình là trưởng. Lời mời/inbox cũ của đội đã giải tán vẫn nằm trong hộp thư người được mời cho tới khi hết hạn; nhận thì báo `invite_expired`.
9. Cần playtest 2–3 tab đăng nhập: lập đội, mời từ bảng Bạn bè, chat tab Đội, chấm minimap khi cùng phòng, thắp 3 trụ trong 10 s, Rương Đồng Tâm 2 người, kiểm `players/{uid}/coins` chỉ +30 một lần mỗi claimId.

### QA (QA_REPORT)
PASS

# QA Report · Pha 9 · Online · Lập Đội & Thử Thách Hợp Tác (`T23`, `T33`, `T24`)

- **Chế độ:** `MODE: VERIFY` (vòng 2 — sau vòng sửa lỗi 1)
- **Kết luận:** **PASS** — Toàn bộ **4 lỗi chặn** từ vòng 1 đã được sửa và kiểm chứng đạt (unit/integration test, kiểm tĩnh rules & bundle, và đo trực tiếp trên Chrome headless CDP với bản build production).
- **Tổng quan:**
  - `node --test frontend/tests/`: **149/149 PASS**, `0` fail (`31` suites, gồm `Ca 13b`, `Ca 2b`, `Ca 5b` từ vòng 1 và test hồi quy HUD mới cho lỗi 4a–4c).
  - `npm --prefix frontend run build`: **PASS (`0` lỗi)**, `771 modules`; chunk trang chủ `index-DJ35l2Mo.js` **`81.75 kB`** (gzip `26.42 kB`, `0` rò mã `online/` hay `DECK_CARDS`, `+0.13%` so với Pha 8 `81.64 kB`, `+0.99%` so với baseline `80.95 kB`).
  - Toàn bộ 5 vùng `?debug&tp=` (ngày, đêm, lễ hội, `&bots=7`) đều **`< 90` draw calls** (cao nhất `78/90` tại `cho-noi` lễ hội đêm).
  - Vòng đời WebGL/Audio & giải phóng GPU (`3` chu kỳ SPA `/game3d → / → history.back()`): `liveGL: 1 → 0 → 1`, `activeAudio = 0`, `buffersCreated +328` / `buffersDeleted +194` mỗi vòng (`100%` `3/3` buffer của `CoopSites` được `dispose()`), `0` lỗi console/exception.
  - HUD di động & z-index toast: `844×390` hết chồng lấn với `.harbor-interact` (kể cả chuỗi Coop đầy đủ) và `.harbor-emotes`; `390×844` & `844×390` hiển thị đủ chấm `.vv-chat-dot` (`8×8 px`) và badge tab `Đội` (`0` cắt); `.harbor-toast` (`z-index: 70`) nổi rõ trên `.vv-friends-backdrop` (`z-index: 60`).

---

## 1. Kiểm chứng 4 lỗi chặn vòng 1

| # | Lỗi vòng 1 | Kiểm chứng vòng 2 | Trạng thái |
|---|---|---|---|
| 1 | `database.rules.json:352` dùng `.numChildren()` không tồn tại trong Firebase RTDB Security Rules | `teams/$team/.write` kiểm 4 ghế cố định `slots/0..3`; quét toàn bộ phương thức trong `database.rules.json` chỉ gồm API hợp lệ (`beginsWith`, `child`, `endsWith`, `exists`, `hasChildren`, `isBoolean`, `isNumber`, `isString`, `matches`, `parent`, `replace`, `val` — `0` phương thức lạ); `T23` `Ca 13b` **PASS**. | **ĐÃ SỬA** |
| 2 | `roomService.readRooms()` bỏ qua `preferRoomIds` khi `kp-1` rỗng | `readRooms(preferRoomIds)` đọc bổ sung mọi `kp-1..kp-20` hợp lệ trong `preferRoomIds` chưa có trong `rooms`; `T33` `Ca 5b` (`kp-1` rỗng, đồng đội ở `kp-2` → A vào `kp-2`) **PASS**. | **ĐÃ SỬA** |
| 3 | `chatViewReducer` không dọn `unread` của kênh đội cũ khi rời/đổi đội | `case 'team'` xóa `unread`, `lastSeenAt`, `latestAt` của `team:<teamId cũ>` bất biến; `T33` `Ca 2b` **PASS**. | **ĐÃ SỬA** |
| 4a | Mobile ngang `844×390`: `.vv-chat.is-open` đè `.harbor-interact` & `.harbor-emotes` | Đo Chrome CDP `844×390` đủ 3 nút (`Trực tuyến`, `Bạn bè 3`, `Đội 4/4 2`) + chat mở + Coop HUD đầy đủ `"Thắp 3 Trụ Đèn Đá cùng lúc · Còn 7 s · 2/3 trụ"`: `.harbor-online-bar` rộng **`270.9 px`** (`x: 18..288.9`), `.vv-chat.is-open` ở **`x: 296.9..526.9`** (`< 530 px`), cách `.harbor-interact` (`x: 541.4..826`) **`+14.5 px`** và cách `.harbor-emotes` (`x: 646..832`) **`+119.1 px`** — **`0` chồng lấn**. | **ĐÃ SỬA** |
| 4b | `390×844` & `844×390`: cắt badge tab `Đội` & bóp `.vv-chat-dot` | Đo Chrome CDP cả hai viewport (gồm ca dài `Vùng · Đảo Sương Mù 5` + `Bạn bè` chấm đỏ + `Đội 12`): `.vv-chat-dot` giữ nguyên **`8×8 px`**, badge `Đội 2` (`20×20 px`) & `Đội 12` (`23.8×20 px`) không bị cắt (`clippedInTab: false`, `clippedInWrap: false`), tab đầu co ellipsis sạch, nút đóng `44×44 px` không bị đẩy lệch. | **ĐÃ SỬA** |
| 4c | `.harbor-toast` (`z-index: 25`) nằm sau `.vv-friends-backdrop` (`z-index: 60`) | Đo Chrome CDP: `toastZ = 70 > backdropZ = 60`, `document.elementFromPoint` tại tâm toast trả về phần tử bên trong `.harbor-toast` (`toastAboveBackdrop: true`). | **ĐÃ SỬA** |

---

## 2. Kết quả từng lệnh kiểm thử

| Lệnh | Kết quả | Ghi chú |
|---|---|---|
| `node --test frontend/tests/` | **PASS (`149/149`, `0` fail)** | `31` suites, `524.1 ms`. Bổ sung thêm 1 test hồi quy HUD Pha 9 trong `frontend/tests/T33-team-chat-minimap-room.test.mjs`. |
| `npm --prefix frontend run build` | **PASS (`0` lỗi)** | `771 modules`, `3.28 s`. Chunk trang chủ `index-DJ35l2Mo.js`: **`81.75 kB`** (gzip `26.42 kB`), `0` rò khóa `online/teams`, `online/coop`, `online/rewardClaims`, `DECK_CARDS`, `TeamPanel`, `CoopSites`. Chunk lười: `TeamPanel-CraoRlU0.js` `6.85 kB`, `teams-C_G3vvDj.js` `9.77 kB`, `ChatPanel-ByYnYeR1.js` `15.17 kB`, `transport-BQeop8KX.js` `26.03 kB`, `GameRoute-BgHQlrtM.js` `230.20 kB`, `online-CyDPE7Pf.css` `14.87 kB`. |
| `node scripts/verify-t02-registry.mjs` | **PASS** | `12` ô neo V1 walkable & ≥ 3 m, `7` lá bài cũ, `3` NPC công khai (`4` tổng). |
| `node scripts/verify-t04-terrain.mjs` | **PASS** | `12` ô neo V2 walkable, Đồi Trúc 3 tầng (`1.20 → 2.68 → 4.62 m`), Cầu Vòm `2.93 m`, đường thuyền & rào Đảo Sương Mù đạt. |
| `node scripts/playtest-harbor.mjs http://127.0.0.1:5195 9338` | **Đạt toàn bộ kịch bản & 5 vùng** | 4 chu kỳ thoát/vào `/game3d`, 5 vùng ngày/đêm/lễ hội `< 90` draw calls, 3 dấu mực đêm, đào kho báu, thuyền/câu cá/đua thuyền, Đảo Sương Mù, Lễ hội Hồi 4, Hộ chiếu PNG `1080×1350`, điều khiển bàn phím/mobile & `/minigame`. Dòng 438 chỉ xuất hiện cảnh báo hiệu năng driver SwiftShader `GL Driver Message: GPU stall due to ReadPixels` của Chrome headless (`0` lỗi ứng dụng / WebGL / Audio). |
| Kiểm thử Chrome headless CDP Pha 9 (`vite preview` `127.0.0.1:5195`, CDP `9338`) | **PASS** | Đạt toàn bộ: 5 vùng + `&bots=7`, vòng đời WebGL/Audio/GPU buffer `3` chu kỳ, solo T10 Trụ Đèn Đá + `COOP_CHEST`, Web/SEO/ảnh `alt`/cô lập mạng, HUD `1280×800` / `390×844` / `844×390`, z-index toast trên modal. |

---

## 3. Số đo & vị trí đo

### 3.1 Draw calls, tam giác & FPS ở 5 vùng `?debug&tp=` (Chrome headless SwiftShader, `1280×800`, DPR 1)

| Vùng (`?debug&tp=`) | Tọa độ đo `(x, y, z)` | Ngày (không bot) Calls / Tris / FPS | Đêm Calls / Tris / FPS | Lễ hội đêm Calls (đỉnh) / Tris | `&bots=7` (ngày) Calls / Tris / FPS | Chênh `+bots=7` |
|---|---:|---:|---:|---:|---:|---:|
| `lang` | `(0.0, 0.74, 3.5)` | **67** / `137.034` / `7–10` | **68** / `137.234` / `6–8` | **73** (`76`) / `150.962` | **69** / `139.022` / `2` | **`+2`** |
| `doi-truc` | `(0.0, 1.20, -26.5)` | **64** / `132.090` / `8–10` | **65** / `132.290` / `8` | **70** (`70`) / `145.706` | **66** / `134.078` / `7` | **`+2`** |
| `hai-dang` | `(35.5, 0.78, 2.0)` | **68** / `111.320` / `6–9` | **70** / `111.522` / `9` | **76** (`76`) / `124.718` | **70** / `113.308` / `6` | **`+2`** |
| `cho-noi` | `(-1.5, 0.68, 30.5)` | **72** / `123.420` / `6–8` | **74** / `123.622` / `8–9` | **78** (`78`) / `136.846` | **74** / `125.408` / `6` | **`+2`** |
| `dao-suong-mu` | `(-40.5, 1.51, 4.0)` | **55** / `75.478` / `7–10` | **56** / `75.678` / `10` | **61** (`61`) / `88.974` | **57** / `77.466` / `8` | **`+2`** |

- Toàn bộ 5 vùng đều **`< 90` draw calls** (tối đa `78/90` ở `cho-noi` lễ hội đêm; `lang` `+1` cho Rương Đồng Tâm so với Pha 8, 4 vùng còn lại `+0`; Minimap Canvas 2D `+0`).

### 3.2 Vòng đời WebGL / Audio & giải phóng bộ nhớ GPU (`/game3d?debug&tp=lang`, 3 chu kỳ SPA)
- `enter-1 → leave-1 → reenter-1 → leave-2 → reenter-2 → leave-3 → reenter-3`:
  - `liveGL`: `1 → 0 → 1 → 0 → 1 → 0 → 1`
  - `activeAudio`: `0` xuyên suốt
  - `buffersCreated`: `328 → 656 → 984 → 1312` (`+328`/phiên)
  - `buffersDeleted`: `194 → 388 → 582` (`+194`/lần rời cảnh — `100%` `3/3` buffer mới của `CoopSites` được `dispose()`)
  - Lỗi console / uncaught exception: **`0`**.

### 3.3 Bố cục HUD đã đăng nhập (3 nút `.harbor-online-bar` + 3 tab `ChatPanel` + Coop `.harbor-interact`) & z-index toast

| Viewport / Kịch bản | `.harbor-online-bar` `(x, y, w×h)` | `.vv-chat` `(x, y, w×h, % cao)` | Chồng lấn | Tab `ChatPanel` & vùng chạm |
|---|---|---|---|---|
| Desktop `1280×800` (mở) | `(18, 695.9, 317.8×44)` | `(18, 507.9, 340×180, 22.5%)` | **0 chồng lấn** | 3 tab đầy đủ (`122.9`, `84.9`, `68.5 px`), chấm `8×8`, badge `20×20`, nút `44 px` |
| Mobile dọc `390×844` (`Làng Bến`, mở) | `(18, 580, 96.9×144)` | `(18, 412, 244×160, 19.0%)` | **0 chồng lấn** (thu gọn `528..572` cũng `0`) | Tab 1 ellipsis (`69.9 px`), `Bạn bè` chấm **`8×8`** (`clipped: false`), `Đội 2` badge **`20×20`** (`clipped: false`), nút `44 px` |
| Mobile dọc `390×844` (`Đảo Sương Mù 5` + `Đội 12`) | `(18, 580, 96.9×144)` | `(18, 412, 244×160, 19.0%)` | **0 chồng lấn** | Tab 1 (`66 px`, badge `20×20`), `Bạn bè` (`69.4 px`, chấm `8×8`), `Đội 12` (`62.6 px`, badge `23.8×20`) — **`0` cắt** |
| Mobile ngang `844×390` (mở + Coop HUD đầy đủ) | `(18, 226, 270.9×44)` | `(296.9, 229.1, 230×142.9, 36.6%)` (`max 40.0%`) | **0 chồng lấn** (cách `.harbor-interact` `x: 541.4` **`+14.5 px`**, cách `.harbor-emotes` `x: 646` **`+119.1 px`**) | Tab 1 ellipsis (`55.9 px`), `Bạn bè` chấm **`8×8`**, `Đội 2` badge **`20×20`** (`0` cắt), nút `44 px` |
| Mobile ngang `844×390` (`Đảo Sương Mù 5` + `Đội 12`) | `(18, 226, 270.9×44)` | `(296.9, 216, 230×156, 40.0%)` | **0 chồng lấn** | Tab 1 (`52 px`, badge `20×20`), `Bạn bè` (`69.4 px`, chấm `8×8`), `Đội 12` (`62.6 px`, badge `23.8×20`), đóng `44×44` — **`0` cắt** |
| Mobile ngang `844×390` (thu gọn) | `(18, 226, 270.9×44)` | `(18, 174, 340×44, 11.3%)` | **0 chồng lấn** | `questPill` kết thúc `y = 147.3 < 174`, `stick` ở `y = 278` |
| Modal `FriendsPanel` + toast mời đội | — | — | Toast nằm trên modal | `.harbor-toast` `z-index: 70` > `.vv-friends-backdrop` `z-index: 60`; `elementFromPoint` trả phần tử trong `.harbor-toast` |

### 3.4 Kiểm thử solo T10 & Web / SEO / cô lập mạng
- **Solo Trụ Đèn Đá (`doi-truc`, đêm, `(-3.52, -27.12)`):** hiển thị `"Thắp trụ 1010 · 0/3 · thứ tự 1010 → 1054 → 2010 F"` (không hiện `[E]` hợp tác), bấm `F` thắp trụ thành công.
- **Solo `COOP_CHEST` (`lang`, `(-5.20, 7.79)`):** chỉ hiển thị `"Đào F"` của kho báu gần đó, không hiện `[E]` hợp tác.
- **`/`:** `title = "Vietverse | Văn hóa Việt thăng hoa"`, `1` `<h1>`, `13/13` ảnh có `alt`, `overflowX = false`, `0` lỗi console/exception, `0` request online.
- **`/explore`:** `title = "Vietverse | Khám Phá"`, `2/2` ảnh có `alt`, `overflowX = false`, `0` lỗi console/exception, `0` request online.
- **`/profile`:** `title = "Vietverse | Hồ Sơ Cá Nhân"`, `1` `<h1>`, `1/1` ảnh có `alt`, `overflowX = false`, `0` lỗi console/exception, `0` request online.
- **`/game3d?offline`:** `title = "Bến Vạn Sắc · Vietverse"`, `1` `<h1>`, `1/1` ảnh có `alt`, `hasTeamBtn = false`, `hasChat = false`, `0` lỗi console/exception, `0` tải chunk/CSS/request của `online/`.

---

## 4. Ghi chú không chặn (để Reviewer / Pha sau tham khảo)
- Các mục **NÊN SỬA / GỢI Ý** chưa nằm trong vòng sửa lỗi chặn (đã ghi rõ trong `HANDOFF.md`): đối soát `onlineReceipts` trước khi gọi `grantOnlineReward`, chống double-click nút "Mời vào đội" / race `accept()` song song, lọc lời mời hết hạn khi render `TeamPanel`, và reset `L.handled` khi tải lại trang trong vòng 10 phút sau khi hoàn thành Coop.
- Kiểm thử thực tế 2–3 tài khoản đăng nhập song song trên Firebase RTDB sau khi người dùng deploy `database.rules.json` sẽ được thực hiện theo bảng kiểm ở `T27`.

## 2026-12-03 10:10 (UTC+7) - T28 - Pha 6 · Âm Thanh V2 & Bộ Thẻ Bài 120 Lá (autopilot 4 agent)

- **Quy trinh:** Architect (spec) -> QA viet test -> Builder (claude) -> QA kiem thu: PASS -> Reviewer: PASS.
- **Deploy:** Deploy kenh preview `demo-react` thanh cong: https://vvss-b7a49--demo-react-g7duiaip.web.app/game3d

### Builder (HANDOFF)
# HANDOFF — Pha 6 · lô T28 (vòng sửa sau QA/Review FAIL)

## Phạm vi lô
`T28` — Thẻ bài phần 2 (**Skill: web**, `.claude/skills/vietverse-web`). Vòng này chỉ sửa 3 lỗi chặn trong `QA_REPORT.md` / `REVIEW.md` và 2 mục "nên sửa" nhỏ của Reviewer. Phần T28 gốc giữ nguyên như HANDOFF vòng trước: `sealCards.js`, `cardCatalog.js`, `chapters.js`, HomePage, các modal.

## Lỗi đã sửa
1. **Lỗi 2 (HeritageSealBoard tải ảnh full):** trong `frontend/src/game/ui/StampRitualModal.jsx`, destructuring đã thêm `thumb`, và `<img src={thumb || image} alt="" loading="lazy" decoding="async" />`. Icon 40×48 giờ tải `/assets/cards/thumb/*.webp`. Ca 15 của `T28-seal-cards.test.mjs` đã xanh.
2. **Lỗi 1 (vỡ bố cục quạt hero `/`):** viết lại khối quạt trong `frontend/src/pages/HomePage.css`:
   - `.card-inner img` có `aspect-ratio: 2/3; object-fit: cover`, nên cả 7 lá cùng tỉ lệ 2:3. `the3.png` (ảnh ngang) bị cắt vừa khung theo §5 spec.
   - Mỗi lá dùng biến `--w` (rộng), `--x` (tâm ngang), `--r` (góc quạt). Bảy keyframe `rise1..7` gộp thành một `riseFan`, chuyển động từ `translateX(--x) translateY(108%) rotate(--r)` lên `translateY(0)`. Thứ tự delay giữ như cũ.
   - Desktop: rộng 140/160/180/**200**/180/160/140 px, tức cao 210/240/270/**300**/270/240/210 px. Tâm các lá ở 0, ±150, ±290, ±420 px; góc ±4.5°, ±9°, ±14°. `.card-4` là lá cao nhất (300 px, khi hover ≈ 300·1.06 + 30 ≈ 348 px). Như vậy lá thấp hơn đáy placard (bottom 356 px) và thấp xa `.tagline-row` (≈ 452 px tính từ đáy ở 1280×800).
   - Mobile (`max-width: 760px`): rộng 92/108/124/**140** px, cao lá giữa 210 px (hover ≈ 253 px), thấp hơn placard mobile (bottom 286 px). Tâm các lá ở 0, ±70, ±124, ±172 px.
   - Gộp luôn mục "nên sửa" 1: `.card-inner` chuyển sang `overflow: hidden` và `border-radius: 6px`, nên vệt `.card-sheen` không tràn ra ngoài lá nữa. Bóng `drop-shadow` chuyển từ `img` lên `.card-inner`, vì nếu để trên img thì bóng bị overflow cắt mất. Trạng thái `has-hover` cũng giữ drop-shadow cộng thêm brightness/saturate. `transform-style: preserve-3d` bị bỏ, vì `overflow: hidden` đằng nào cũng làm phẳng; tilt rotateX/Y của lá active vẫn chạy.
3. **Lỗi 3 (`scripts/verify-t02-registry.mjs:94`):** assertion đổi sang quy ước mới: seal 3 bắt đầu bằng `/assets/images/the3.png`, các seal còn lại bắt đầu bằng `/assets/cards/full/`. File này **nằm ngoài danh sách phạm vi T28** trong TASKS.md. Builder vẫn sửa 1 assertion vì QA và Reviewer đều xếp nó là lỗi chặn. Đây không phải test QA trong `frontend/tests/`.
4. **Nên sửa 2 (Reviewer):** trong `frontend/src/game/game.css`, `.harbor-found-seals img` có thêm `aspect-ratio: 2/3; object-fit: cover`. `game.css` không có trong danh sách phạm vi; chỉ thêm 2 dòng CSS này.

## File đã sửa vòng này
- `frontend/src/game/ui/StampRitualModal.jsx`
- `frontend/src/pages/HomePage.css`
- `frontend/src/game/game.css`
- `scripts/verify-t02-registry.mjs`

## Kết quả
- **Test:** `node --test frontend/tests/` → **168/168 pass**, 0 fail.
- **Build:** **PASS** (0 lỗi).
- `node scripts/verify-t02-registry.mjs` → PASS (exit 0). `node scripts/verify-t04-terrain.mjs` → PASS.
- **Chunk trang chủ:** trước T28 `index-DJ35l2Mo.js` 84 037 B (gzip 26.42 kB). Sau `index-DlgytUTG.js` **84 889 B** (82.57 kB, gzip 26.89 kB), tăng +1.0 %. Chuỗi `"Nhà tù Côn Đảo"` xuất hiện **0** lần. Sửa CSS không làm đổi kích thước JS.
- Draw calls `/game3d`: không chạm cảnh 3D nên không đổi.

## QA/Reviewer cần soi kỹ
1. **Đo lại tọa độ quạt `/`** ở 1280×800 và 390×844, cả khi hover/click lá. Cần xác nhận lá không đè `.wordmark`, `.tagline-row` hay `.card-placard`, và `.card-4` là lá cao nhất. Builder chưa mở trình duyệt. Riêng mobile, lá ngoài cùng (tâm ±172 px, rộng 92 px) tràn mép màn 390 px khoảng 20 px; bố cục cũ cũng tràn.
2. **Biến CSS trong `@keyframes`** (`var(--x)`, `var(--r)`): Chrome, Firefox và Safari hiện đại đều hỗ trợ. Cần kiểm hiệu ứng trồi lên không giật và đứng đúng vị trí cuối.
3. **`the3.png` bị cắt 2:3 bằng `object-fit: cover`**: cần kiểm trực quan xem Văn Miếu còn dễ nhận ra không.
4. **`sizes`** vẫn giữ đúng spec là `(max-width: 600px) 120px, 180px`. Lá hiển thị giờ rộng 140–200 px nên khá khớp; trên DPR 2 trình duyệt có thể chọn thumb 400w cho lá 200 px, vừa đủ nét. Spec §4 có ghi "Không đổi CSS, kích thước, animation", mâu thuẫn với §5 và yêu cầu sửa của QA. Builder theo QA/§5, Architect nên cập nhật spec.
5. Hai chỗ sửa ngoài danh sách phạm vi (`scripts/verify-t02-registry.mjs`, `game.css`) đã nêu ở trên.

### QA (QA_REPORT)
PASS

## Lô công việc
- **Pha:** Pha 6 · Âm Thanh V2 & Bộ Thẻ Bài 120 Lá
- **Task:** `T28` — Thẻ bài phần 2 · thay ảnh bài cũ bằng `DECK_CARDS`, gắn 7 Mảnh Ấn với lá mới (`Skill: web`, spec `docs/specs/T28.md`, brief `docs/briefs/t28-the-bai.md`)
- **Kết luận:** Cả **3 lỗi chặn** và **2 mục nên sửa** từ vòng trước đã được khắc phục hoàn toàn và xác minh qua unit test, script hồi quy, kiểm thử trình duyệt headless (Chrome CDP) và đối chiếu ảnh chụp màn hình. QA bổ sung thêm `Hồi quy 4` trong `frontend/tests/T28-seal-cards.test.mjs` để khóa quy tắc CSS 2:3 & `overflow: hidden` cho quạt hero và `.harbor-found-seals img`; không sửa mã nguồn trong `frontend/src/`.

---

## 1. Kết quả từng lệnh kiểm thử

| Lệnh | Kết quả | Chi tiết |
|---|---|---|
| `node --test frontend/tests/` | **PASS (`169/169`)** | 35 suites, `0` fail (`484 ms`) — gồm `baseline-regression.test.mjs` và `T28-seal-cards.test.mjs` (đã xanh Ca 15 và thêm `Hồi quy 4`) |
| `npm --prefix frontend run build` | **PASS (`0` lỗi)** | Vite 5.4.21, 772 modules (`3.31 s`) |
| `node scripts/verify-t02-registry.mjs` | **PASS (exit `0`)** | 12 ô neo V1 walkable ≥ 3 m, 7 lá bài khớp quy ước T28 (`the3.png` & `/assets/cards/full/`), 3 NPC công khai |
| `node scripts/verify-t04-terrain.mjs` | **PASS (exit `0`)** | 12 ô neo V2 walkable ≥ 3 m, Đồi Trúc 3 tầng (`4.62 m`), gầm cầu `2.93 m`, tuyến thuyền & sương mù đạt |
| `node scripts/cards/build-deck.mjs` | **PASS (exit `0`)** | 58 lá (40 thường, 16 phép, 2 đặc biệt), `git diff --stat frontend/src/game/content/deckCards.js` rỗng |
| `node scripts/playtest-harbor.mjs http://127.0.0.1:5199 9342` | **PASS (exit `0`)** | Đạt toàn bộ kịch bản `/game3d` trên Chrome headless (`--headless=new`): GLB, emotes, Sổ cá, Đèn Lồng, 4 chu kỳ thoát/vào `/game3d`, 5 vùng ngày/đêm/lễ hội `< 90` draw calls, Đảo Sương Mù, Hộ chiếu PNG `1080×1350`, mobile & `/minigame`; `0` lỗi WebGL/Audio hoặc exception |
| Kiểm thử trình duyệt T28 trên Chrome headless CDP (`vite preview` `http://127.0.0.1:5197/`, `1280×800` DPR 1 & 2, `1280×720`, mobile `390×844` DPR 2, cộng kiểm mạng không cache trên `/game3d`) | **PASS** | Đạt toàn bộ bố cục, mạng ảnh `thumb`/`full`, modal, link AR và xuất PNG `1080×1350` |

---

## 2. Số đo & vị trí đo

### 2.1 Dung lượng chunk trang chủ (`frontend/dist/assets/`)
- **Trước T28** (theo `HANDOFF.md`): `index-DJ35l2Mo.js` = `84,037 B` (`81.75 kB`, gzip `26.42 kB`)
- **Sau T28** (đo trực tiếp trên `frontend/dist/assets/index-DlgytUTG.js`): `84,889 B` (`82.57 kB`, gzip `26.89 kB`)
- **Chênh lệch:** `+852 B` (`+1.01%` raw, `+1.78%` gzip) — đạt ngưỡng `≤ 20%`.
- **Cô lập bộ bài 58 lá:** chuỗi `"Nhà tù Côn Đảo"`, `"do-0"`, `"DECK_CARDS"` đều xuất hiện **`0` lần** trong `index-DlgytUTG.js`; chỉ chứa dữ liệu nhẹ từ `sealCards.js` (`"phep-do-trongdong"`).

### 2.2 Xác minh bố cục quạt hero trang chủ `/` (Lỗi 1 + mục nên sửa 1)
Đo trên `vite preview` (`http://127.0.0.1:5197/`) qua Chrome CDP và đối chiếu ảnh chụp màn hình:

- **Hiệu ứng `@keyframes riseFan` dùng `var(--x)` / `var(--r)` (`1280×800` DPR 1):**
  - `t = 350 ms`: `.card-4` đang trồi (`top = 662.1 px`, `opacity = 0.996`), `.card-1`/`.card-7` còn đợi delay `0.78 s` (`opacity = 0`).
  - `t = 950 ms`: `.card-4` gần về đích (`top = 500.7 px`, `opacity = 1`), `.card-1`/`.card-7` trồi đối xứng (`top = 738.4 px`, `left = 98.3 / 989.1 px`, `opacity = 0.885`).
  - `t = 1500 ms` → `2400 ms`: `.card-4` ổn định ở `top = 500 px`, `.card-1`/`.card-7` ổn định ở `top = 579.3 px` (`opacity = 1`). Chuyển động mượt, không giật, đứng đúng vị trí cuối.
- **Desktop `1280×800` (DPR 1):**
  - `.wordmark`: `y = 248.2..308.8 px` · `.tagline-row`: `y = 322.8..347.8 px`.
  - Trạng thái nghỉ (đối xứng hoàn toàn, `.card-4` cao nhất):
    - `.card-4` (`do-5.webp`): `200×300 px` (`y = 500..800 px`) — thấp hơn `.tagline-row` `152.2 px`.
    - `.card-3` (`the3.png`) & `.card-5` (`dacbiet-muaroinuoc.webp`): đều `top = 523.8 px`, `bottom = 807.1 px`, `w = 200.6`, `h = 283.3`.
    - `.card-2` & `.card-6`: đều `top = 550.4 px`, `bottom = 812.5 px`.
    - `.card-1` & `.card-7`: đều `top = 579.3 px`, `bottom = 816.9 px`.
  - Khi kích hoạt / hover `.card-4`:
    - `.card-placard.show`: `y = 367..444 px` (nội dung `Lá bài IV · Nghệ thuật Hát Bội · Di sản sân khấu cổ truyền dân tộc`).
    - `.card-4 .card-inner` (click): `top = 461 px` — thấp hơn đáy `.card-placard` **`17.0 px`**.
    - `.card-4 .card-inner` (hover sát mép trên để nghiêng tối đa): `top = 461.6 px` — vẫn thấp hơn đáy `.card-placard` **`17.6 px`**, không chạm `.tagline-row` hay `.wordmark`.
  - Khi kích hoạt `.card-3` (`Lá bài III · Văn Miếu Quốc Tử Giám`) và `.card-1` (`Lá bài I · Trống đồng Đông Sơn`): placard hiện đúng tên cũ; `card3Inner.top = 485.4 px` (`41.4 px` dưới placard).
  - Kiểm tra trực quan ảnh chụp:
    - `.card-inner` có `overflow: hidden`, `border-radius: 6px`, `filter: drop-shadow(...)` — **không còn vệt `.card-sheen` tràn ngoài lá**.
    - `the3.png` cắt `2:3` bằng `object-fit: cover`: Khuê Văn Các / mái đao, bậc tam cấp và dấu `SẮC` vẫn rõ ràng, dễ nhận ra và hài hòa chiều cao với `.card-5`.
- **Mobile `390×844` (DPR 2):**
  - `scrollWidth = 390 px` (`innerWidth = 390 px`) — **không phát sinh cuộn ngang**.
  - `.wordmark`: `y = 274.9..331.1 px` · `.tagline-row`: `y = 345.1..365.1 px`.
  - Trạng thái nghỉ: `.card-4` (`140×210 px`, `y = 634..844 px`) là lá cao nhất; `.card-3`/`.card-5` đối xứng (`top = 653.7 px`), `.card-2`/`.card-6` đối xứng (`top = 675.5 px`), `.card-1`/`.card-7` đối xứng (`top = 699 px`).
  - Khi kích hoạt `.card-4`: `.card-placard.show` `y = 470..558 px`; `.card-4 .card-inner` `top = 597.7 px` — thấp hơn đáy `.card-placard` **`39.7 px`**, không đè chữ.
  - Khi kích hoạt `.card-3`: `.card-3 .card-inner` `top = 617.9 px`, Văn Miếu dễ nhận ra.
- **Mạng ảnh, SEO & truy cập trên `/`, `/explore`, `/ar`:**
  - `/` (cả DPR 1, DPR 2 và mobile DPR 2): tải đúng **6 file `/assets/cards/thumb/*.webp`** + **`/assets/images/the3.png`**; **`0` request** tới `the{1,2,4,5,6,7}.png`; `document.title = "Vietverse | Văn hóa Việt thăng hoa"`; `<h1> = "Giới Thiệu Dự Án"`; `imgsMissingAlt = 0`; `0` console error / exception.
  - `/explore`: `document.title = "Vietverse | Khám Phá"`, `imgsMissingAlt = 0`, `0` request tới `the[1-7].png`, `0` lỗi console.
  - `/ar?card=phep-do-trongdong`: `document.title = "Vietverse | Trải Nghiệm AR"`, giữ nguyên query `?card=phep-do-trongdong`, `0` lỗi console/exception.

### 2.3 Xác minh các modal `/game3d` (Lỗi 2, PNG chia sẻ & mục nên sửa 2)
Đo trên `/game3d?debug&tp=lang` (đủ 7 Mảnh Ấn + 3 chương đã in + 3 Mảnh Bản Đồ), gồm kiểm tra mạng **tắt cache (`Network.setCacheDisabled(true)`)**:

- **`HeritageSealBoard` (`AtlasDeckModal` tab *Mảnh Ấn*):**
  - Cả 6 icon WebP (`40×48 px`) tải **`/assets/cards/thumb/*.webp`** (`naturalWidth: 400`, `naturalHeight: 600`), Mảnh Ấn 3 tải `/assets/images/the3.png`, đều `loading="lazy"` và hiển thị đầy đủ.
  - Mạng không cache khi mở `AtlasDeckModal` (cả tab *Mảnh Ấn* và *Bộ Bài Bản Sắc*) và `TreasureMapModal`: **`0` request tới `/assets/cards/full/*`**, **`0` request tới `the{1,2,4,5,6,7}.png`**.
- **`AtlasDeckModal` (tab *Bộ Bài Bản Sắc*):** 3 ảnh chương dùng `thumb` (`phep-do-trongdong.webp`, `the3.png`, `vang-3.webp`), `loading="lazy"`, có `alt` đầy đủ.
- **`StampRitualModal` (cả 3 chương `hanoi`, `danang`, `saigon`):**
  - Ảnh xem trước dùng `cardThumb` (`400×600` WebP / `the3.png`), `loading="lazy"`.
  - Link AR đúng spec: `/ar?card=phep-do-trongdong` (Hà Nội), `/ar` (Đà Nẵng), `/ar?card=vang-3` (Sài Gòn).
  - Tải thẻ PNG kỷ niệm (`downloadKeepsakeCard` vẽ từ `chapter.cardImage` bản `full`): thành công cả 3 file PNG chuẩn **`1080×1350`**:
    - `vietverse-ban-sac-hanoi.png`: `868,602 B` (`1080×1350`)
    - `vietverse-ban-sac-danang.png`: `566,394 B` (`1080×1350`)
    - `vietverse-ban-sac-saigon.png`: `766,976 B` (`1080×1350`)
    - `0` `SecurityError`, `0` lỗi console.
- **`TreasureMapModal` (`.harbor-found-seals img`):**
  - Cả 7 ảnh dùng `thumb` (`400×600` WebP + `the3.png`), `loading="lazy"`, `alt` mô tả đầy đủ, `aspect-ratio: 2 / 3`, `object-fit: cover` — kích thước hiển thị đồng đều **`73.4×110.1 px`** (tỉ lệ `0.667`).

### 2.4 Hiệu năng `/game3d` ở 5 vùng (`scripts/playtest-harbor.mjs`, `1280×800`, Chrome headless mặc định)

| Vùng (`?debug&tp=`) | Ngày (calls / peak / tris / avgFps) | Đêm (calls / peak / tris / avgFps) | Lễ hội đêm (calls / peak / tris / avgFps) | Ngưỡng `< 90` |
|---|---:|---:|---:|---|
| `lang` | `67 / 67 / 137,034 / 135` | `68 / 68 / 137,234 / 149` | `73 / 73 / 150,962 / 147` | Đạt |
| `doi-truc` | `64 / 64 / 132,090 / 146` | `65 / 65 / 132,290 / 148` | `70 / 70 / 145,706 / 147` | Đạt |
| `hai-dang` | `68 / 68 / 111,320 / 148` | `70 / 70 / 111,522 / 147` | `76 / 76 / 124,454 / 148` | Đạt |
| `cho-noi` | `72 / 72 / 123,420 / 148` | `74 / 74 / 123,622 / 148` | `78 / 78 / 137,374 / 147` | Đạt |
| `dao-suong-mu` | `55 / 55 / 75,478 / 148` | `56 / 56 / 75,678 / 148` | `61 / 61 / 88,710 / 148` | Đạt |

---

## 3. Ghi chú không chặn (để Reviewer/Architect lưu ý)
1. **Phạm vi file đã sửa (đã ghi rõ trong `HANDOFF.md`):** `scripts/verify-t02-registry.mjs` (cập nhật 1 assertion theo quy ước đường dẫn ảnh T28) và `frontend/src/game/game.css` (thêm 2 dòng `aspect-ratio: 2 / 3; object-fit: cover` cho `.harbor-found-seals img`) nằm ngoài bảng phạm vi ban đầu của `TASKS.md`, được sửa để giải quyết trực tiếp lỗi chặn QA và góp ý Reviewer.
2. **Màn hình laptop thấp (`1280×720`):** lá `.card-4` khi active (`top = 381 px`) vẫn thấp hơn `.card-placard` (`bottom = 364 px`) `17 px` và không đè lên `.tagline-row`; tuy nhiên bản thân `.card-placard` (dùng `bottom: 356px` sẵn có trước T28, không sửa trong T28) có chạm `.tagline-row` (`bottom = 307.8 px`) ở chiều cao 720 px — đây là hành vi có từ trước, không phải hồi quy của T28.
3. **Đồng bộ văn bản spec:** `docs/specs/T28.md` §2.4 còn câu *"Không đổi CSS, kích thước, animation"* trong khi §5 cho phép chỉnh CSS khi tỉ lệ ảnh WebP khác PNG cũ; Architect có thể cập nhật cho khớp sau.

## 2026-12-03 11:45 (UTC+7) - T25..T26 - Pha 10 · Online · Khung Minigame, Quiz Thẻ Bài & Đua Thuyền Nhiều Người (autopilot 4 agent)

- **Quy trinh:** Architect (spec) -> QA viet test -> Builder (claude) -> QA kiem thu: PASS -> Reviewer: PASS.
- **Deploy:** Deploy kenh preview `demo-react` thanh cong: https://vvss-b7a49--demo-react-g7duiaip.web.app/game3d

### Builder (HANDOFF)
# HANDOFF — Builder · Pha 10 · Vòng sửa lỗi theo QA_REPORT.md / REVIEW.md (FAIL)

- **Phạm vi lô:** `T25`, `T34`, `T26` (BATCH_PLAN). Vòng này chỉ sửa các lỗi QA và Reviewer đã nêu, không thêm tính năng.
- **Test:** `node --test frontend/tests/` → **219/219 pass, 0 fail** (gồm 3 test hồi quy mới của QA: `T25 Ca 20b`, `T25 Ca 21b`, `T34 Hồi quy CSS`). Không sửa test.
- **Build:** `npm --prefix frontend run build` → **PASS, 0 lỗi** (chỉ còn cảnh báo cũ chunk > 500 kB của three/firebase/Adventure).
- **Chunk trang chủ** `index-*.js`: **82,60 kB** (gzip 26,89 kB), bằng vòng trước (82,60 kB), không tăng. `QuizGame-*.js` 5,32 kB, `MatchLobby-*.js` 9,89 kB, `GameRoute-*.js` 241,12 kB (+0,46 kB).
- Skill: T25/T34 → `web`; T26 (chỉ dòng Voyage) → `game`.

---

## Lỗi chặn đã sửa

### Lỗi 1 · CSS `.vv-quiz-options` / `.vv-quiz-opt` đụng `ChallengeModal` (T34)
- **File:** `frontend/src/components/online/online.css`
- Tất cả selector quiz option được gắn phạm vi `.vv-quiz `: `.vv-quiz .vv-quiz-options`, `.vv-quiz .vv-quiz-opt`, `… kbd`, `… :disabled`, `.is-picked`, `.is-correct`, `.is-wrong`.
- **Kết quả:**
  - `ChallengeModal` không còn bị ép 2 cột hay chữ trắng.
  - Trong `QuizGame`, độ ưu tiên (0,2,0)/(0,3,0) cao hơn `game.css` (0,1,0)/(0,2,0), nên đáp án sai hiện đúng nền `#8E191B`, chữ `#FAF7F0`, dù `game.css` nạp sau.

### Lỗi 2 · `useMatch` kéo người chơi quay lại sau khi rời trận / kẹt ở sảnh `stale` (T25)
- **File:** `frontend/src/online/hooks/useMatch.js`
- Thêm `dismissedRef` (một `Set` gồm các `matchId` người chơi đã chủ động rời hoặc đóng):
  - `actions.leave()` và `actions.dismiss()` thêm `matchId` vào tập **trước** khi `setMatchId(null)`.
  - `actions.open()` và `actions.join()` gỡ `matchId` khỏi tập khi người chơi chủ động vào lại.
- Effect "tự nhận lại trận" giờ bỏ qua hai loại trận:
  - trận nằm trong `dismissedRef`;
  - trận có `derivePhase(l.match, store.now()) === 'stale'`.
- Thêm `store` vào deps của effect này.

### Lỗi 3 · Rules xóa `matches/$match` so sánh `null > number` (T25)
- **File:** `database.rules.json` (nhánh `.write` của `online.matches.$match`)
- Sửa cả 9 cụm (`host` và `seats/0..7`) từ:
  `!(data.child('players/' + X + '/hb').val() > now - 15000)`
  thành:
  `(!data.child('players/' + X + '/hb').exists() || data.child('players/' + X + '/hb').val() <= now - 15000)`
- Sửa luôn khoảng trắng `&&!newData.child('roster')` → `&& !newData.child('roster')`.
- Repo không có script sinh rules (`scripts/` không chứa đoạn này), nên đã sửa thẳng vào JSON.

## Mục "nên sửa" / gợi ý đã làm cùng đợt (ít rủi ro)
- **`matchService.js` · `leave()`** khi không ở `lobby`: hủy thêm `cancelOnDisconnect` cho `seats/{me.seat}` (nếu là số nguyên) và cho `players/{uid}/left`, ngoài `players/{uid}` đã có.
- **`QuizGame.jsx`:** tách thành 2 effect.
  - Interval 200 ms chỉ phụ thuộc `[nowFn]`.
  - Effect đồng bộ `now` chỉ chạy khi không có `nowFn`.
- **`useMatch.js` · `open`/`join`:** sau `await`, nếu `svc`, `uid` hoặc `roomId` đã đổi thì không `setMatchId`/`setReward`. `latest.current` có thêm `roomId`.
- **`Voyage.jsx:946`:** `if (mpLocked && h.path.length) h.path = [];`, không cấp phát mảng mỗi khung trong 5 s đếm ngược.

## Chưa làm (gợi ý của Reviewer, không chặn)
- `RaceMatchHud` mount đồng thời trong `MatchLobby` và `GameRoute` khi mở lại panel "Trò chơi" giữa lúc đua.
- Lý do chưa làm: phải đổi luồng hiển thị giữa hai component. Nên để Architect quyết định cách hiện (ẩn hẳn hay hiện bản rút gọn).

## Số đo dự kiến
- Không thêm mesh, material hay draw call. Thay đổi ở Voyage chỉ bớt cấp phát.
- Draw calls dự kiến giữ như QA đã đo: 5 vùng `&bots=7` từ 57 đến 74, `cho-noi&bots=7&mprace` là 83 (đều < 90).

## Điểm QA / Reviewer cần soi
1. Chạy lại trên Chrome `getComputedStyle`:
   - `.vv-quiz-opt.is-wrong` của `ChallengeModal`: nền `var(--vv-danger-soft)`, chữ `--vv-ink`, danh sách 1 cột.
   - `QuizGame`: nền `#8E191B`, chữ `#FAF7F0`, 2 cột.
2. Rules mới chưa chạy trên Emulator. Cần xác nhận ca này xóa được:
   - host là người cuối đã rời sảnh (`players/{host}` không còn, `host` giữ uid cũ);
   - rồi người khác gọi `open()`.
3. `dismissedRef` không bị xóa khi đổi `uid`/`roomId`. Không ảnh hưởng vì `matchId` mới là chuỗi ngẫu nhiên 20 ký tự, và người chơi vẫn vào lại được bằng `open`/`join`.

### QA (QA_REPORT)
PASS

# Báo Cáo QA (VERIFY) — Pha 10 · Online · Khung Minigame, Quiz Thẻ Bài & Đua Thuyền Nhiều Người (Vòng Xác Nhận Sau Sửa Lỗi)

- **Lô kiểm thử:** Pha 10 (`T25`, `T34`, `T26`) theo `BATCH_PLAN.md` và `HANDOFF.md`
- **Specs đối chiếu:** `docs/specs/T25.md`, `docs/specs/T34.md`, `docs/specs/T26.md`
- **Kết luận:** **PASS** — Toàn bộ **219/219** unit/integration test (gồm các ca hồi quy mới mở rộng đánh giá nghiêm ngặt rules RTDB, `cancelOnDisconnect` ghế khi `leave()` trong countdown/playing và vào lại trận đã rời), build production (`0` lỗi), 3 script hồi quy, `scripts/playtest-harbor.mjs` và kiểm thử trình duyệt Chrome headless CDP đều đạt. Cả **3 lỗi chặn** và **4 mục nên sửa** từ vòng trước đã được sửa đúng và xác minh lại trực tiếp.

---

## 1. Kết Quả Từng Lệnh Kiểm Thử

| Lệnh | Kết quả | Chi tiết |
|---|---|---|
| `node --test frontend/tests/` | **219/219 PASS (`0` fail)** | 45 suites (`809 ms`), gồm đầy đủ `T25`, `T34`, `T26`, `P10-online-regression` và các bổ sung hồi quy `Ca 19b`, `Ca 20b`, `Ca 21b`, `Hồi quy CSS T34 ↔ ChallengeModal` |
| `npm --prefix frontend run build` | **PASS (`0` lỗi)** | Vite 5.4.21, `780` modules (`3.48 s`), chỉ còn cảnh báo cũ chunk `> 500 kB` của `three`/`firebase` |
| `node scripts/verify-t02-registry.mjs` | **PASS (exit `0`)** | 12 ô neo V1 walkable `≥ 3 m`, 7 lá bài, 3 NPC công khai (4 tổng) |
| `node scripts/verify-t04-terrain.mjs` | **PASS (exit `0`)** | 12 ô neo V2 walkable `≥ 3 m`, Đồi Trúc 3 tầng (`4.62 m`), gầm cầu `2.93 m`, tuyến thuyền & sương mù đạt |
| `node scripts/cards/build-deck.mjs` | **PASS (exit `0`)** | 58 lá (40 thường, 16 phép, 2 đặc biệt), `git diff --stat frontend/src/game/content/deckCards.js` rỗng |
| `node scripts/playtest-harbor.mjs http://127.0.0.1:5195 9338` | **PASS (exit `0`)** | 4 chu kỳ thoát/vào `/game3d` không rò WebGL/Audio, 5 vùng ngày/đêm/lễ hội `< 90` draw calls, Dấu Mực Đêm, kho báu, câu cá/đua solo, Hộ chiếu PNG `1080×1350`, `0` lỗi console/exception |
| Kiểm thử trình duyệt Pha 10 (Chrome headless CDP `1280×800` & mobile touch `390×844` trên `vite preview` cổng `5195`) | **PASS (exit `0`)** | 4 trang web, `/game3d?offline`, `getComputedStyle` cô lập CSS `ChallengeModal` ↔ `QuizGame`, 5 vùng `&bots=7`, `&mprace` khóa đếm ngược + tốc độ công bằng + Cổng 1 + đối chiếu draw call cùng tọa độ không `mprace`, hồi quy đua solo T12 có `fast-oar`, mobile touch `390×844`, `0` lỗi console/exception |

---

## 2. Xác Minh Các Lỗi Đã Sửa Từ Vòng Trước

### 2.1 Lỗi 1 (Chặn · T34 + hồi quy `ChallengeModal`) — ĐÃ SỬA & XÁC MINH TRÊN CHROME
- **Kiểm tra nguồn:** `frontend/src/components/online/online.css` dòng `1099–1150` đã gắn phạm vi `.vv-quiz` cho toàn bộ selector `.vv-quiz-options` / `.vv-quiz-opt` (`kbd`, `:disabled`, `.is-picked`, `.is-correct`, `.is-wrong`).
- **Đo trực tiếp `getComputedStyle` trên bản build `/game3d?debug&tp=lang` (đã nạp đủ cả `online-CkmTJrnd.css` và `GameRoute-DplZBWh5.css`):**
  - **`ChallengeModal` (`.vv-modal-body` ngoài `.vv-quiz`):**
    - `.vv-quiz-options`: `display: grid`, `gridTemplateColumns: "520px"` (**1 cột**).
    - `.vv-quiz-opt.is-wrong`: `backgroundColor: rgb(248, 234, 234)` (`var(--vv-danger-soft)`), `color: rgb(28, 21, 19)` (`var(--vv-ink)`), `borderColor: rgb(158, 27, 30)`, cao `48 px` (tương phản rõ ràng).
    - `.vv-quiz-opt.is-right`: `backgroundColor: rgb(233, 242, 238)`, `color: rgb(28, 21, 19)`.
  - **`QuizGame` (trong `.vv-quiz`, cả desktop `1280×800` lẫn mobile `390×844`):**
    - `.vv-quiz .vv-quiz-options`: `gridTemplateColumns: "206px 206px"` (desktop) / `"179px 179px"` (mobile) (**2 cột đều nhau**).
    - `.vv-quiz .vv-quiz-opt.is-wrong`: `backgroundColor: rgb(142, 25, 27)` (`#8E191B`), `color: rgb(250, 247, 240)` (`#FAF7F0`), cao `52 px` (`≥ 44 px`).
    - `.vv-quiz .vv-quiz-opt.is-correct`: `backgroundColor: rgb(35, 92, 71)` (`#235C47`), `color: rgb(250, 247, 240)` (`#FAF7F0`), cao `52 px`.

### 2.2 Lỗi 2 (Chặn · T25 `useMatch.js`) — ĐÃ SỬA & XÁC MINH
- **Kiểm tra nguồn:** `frontend/src/online/hooks/useMatch.js` dòng `41–42`, `66–79`, `200–237` thêm `dismissedRef` (ghi trước khi `setMatchId(null)` ở `leave()`/`dismiss()`, gỡ khi chủ động `open()`/`join()`), bỏ qua trận trong `dismissedRef` và trận có `derivePhase(l.match, now) === 'stale'`, đồng thời kiểm lại `svc`/`uid`/`roomId` sau `await` của `open()`/`join()`.
- **Xác minh test (`T25 Ca 21b`):**
  - `actions.leave()` khi `store.update` trễ `15 ms` → `matchId` giữ `null`, không bị kéo quay lại sảnh.
  - Gọi lại `actions.join(opened.matchId)` sau khi đã `leave()` → gỡ khỏi `dismissedRef` và vào lại trận thành công.
  - `actions.dismiss()` sau khi sảnh quá `LOBBY_MAX_MS` (`stale`) → `matchId` về `null`, không lặp vô hạn.

### 2.3 Lỗi 3 (Chặn · T25 `database.rules.json`) — ĐÃ SỬA & XÁC MINH BẰNG BỘ ĐÁNH GIÁ NGHIÊM NGẶT
- **Kiểm tra nguồn:** `database.rules.json` dòng `499` đã thay toàn bộ 9 cụm (`host` và `seats/0..7`) bằng `(!data.child('players/' + ... + '/hb').exists() || data.child('players/' + ... + '/hb').val() <= now - 15000)` và thêm khoảng trắng ở `&& !newData.child('roster')`.
- **Xác minh test (`T25 Ca 20b`, bộ đánh giá biểu thức RTDB ném lỗi khi so sánh thứ tự với `null`):**
  1. **Ca host cuối đã rời sảnh** (`players/{host}` và `seats` đã xóa, `host` giữ uid cũ) → B gọi `open()`: `lobbies/$room/$type` `.write` = `true` và `matches/$match` xóa (`!newData.exists()`) = `true`, không gặp lỗi so sánh `null`.
  2. **Trận còn người sống** (`hb = now - 1000`): xóa trận bị từ chối (`false`).
  3. **Host và mọi ghế đều treo `≥ 15 s`**: xóa trận được phép (`true`).

### 2.4 Các Mục "Nên Sửa" Đã Làm Cùng Đợt
- `matchService.js:274–277` (`leave()` trong `countdown`/`playing`): đã xác minh bằng `T25 Ca 19b` (khi B rời giữa trận rồi `storeB.disconnect()` mà chưa kịp chạy `watchMatch`/`armLeftOnDisconnect`, ghế `seats/1` và `players/uidB/left` vẫn giữ nguyên).
- `QuizGame.jsx:39–49`: tách effect interval `200 ms` (`[nowFn]`) và effect đồng bộ `now` (`[nowFn, now]`).
- `Voyage.jsx:946`: `if (mpLocked && h.path.length) h.path = [];`, không cấp phát mảng rỗng mỗi khung khi đếm ngược.
- Ghi chú không chặn từ HANDOFF: `RaceMatchHud` vẫn giữ hành vi hiện tại nếu người chơi mở lại panel "Trò chơi" giữa lúc đua, chờ Architect chốt bố cục nếu cần.

---

## 3. Số Đo & Vị Trí Đo

### 3.1 Dung lượng chunk sau build (`frontend/dist/assets/`)
- **Chunk trang chủ `index-BSKqcWXp.js`:** `82.60 kB` (`84,919 B`, gzip `26.89 kB`), giữ nguyên mức `82.60 kB` của vòng trước và không tăng quá ngưỡng `≤ 20%` so với mốc trước Pha 10 (`84,889 B`, chênh `+0.035%`).
- **Cô lập bộ bài (T34 Ca 14):** `index-BSKqcWXp.js` không chứa `"/assets/cards/thumb/`.
- **Chunk tách riêng:** `QuizGame-Nw13Tcna.js` (`5.32 kB`), `quiz-BGJdwnYN.js` (`3.43 kB`), `MatchLobby-jFgjx3uf.js` (`9.89 kB`), `online-CkmTJrnd.css` (`20.90 kB`), `GameRoute-d04HjV0D.js` (`241.12 kB`), `GameRoute-DplZBWh5.css` (`41.45 kB`).

### 3.2 Hiệu năng 5 vùng `/game3d` (`1280×800`, Chrome headless CDP, DPR 1)

**A. Hồi quy solo (`scripts/playtest-harbor.mjs`, ngày / đêm / lễ hội đêm):**

| Vùng (`?debug&tp=`) | Tọa độ đo `(x, y, z)` | Ngày (peak calls / tris / avgFps) | Đêm (peak calls / tris / avgFps) | Lễ hội đêm (peak calls / tris / avgFps) | Ngưỡng `< 90` |
|---|---|---:|---:|---:|---|
| `lang` | `(0.0, 0.74, 3.5)` | `67 / 137,034 / 164` | `68 / 137,234 / 180` | `73 / 150,962 / 180` | Đạt |
| `doi-truc` | `(0.0, 1.20, -26.5)` | `64 / 132,090 / 177` | `65 / 132,290 / 180` | `70 / 145,706 / 180` | Đạt |
| `hai-dang` | `(35.5, 0.78, 2.0)` | `68 / 111,320 / 179` | `70 / 111,522 / 180` | `76 / 124,674 / 180` | Đạt |
| `cho-noi` | `(-1.5, 0.68, 30.5)` | `72 / 123,420 / 180` | `74 / 123,622 / 180` | `78 / 137,110 / 180` | Đạt |
| `dao-suong-mu` | `(-40.5, 1.51, 4.0)` | `55 / 75,478 / 180` | `56 / 75,678 / 180` | `61 / 88,446 / 180` | Đạt |

**B. 5 vùng với `&bots=7` và đối chiếu T26 `&mprace` (`1280×800`, ban ngày):**

| Cấu hình & vị trí đo | Tọa độ đo `(x, y, z)` | Calls / Peak calls | Tam giác | FPS / avgFps | Ngưỡng `< 90` |
|---|---|---:|---:|---:|---|
| `?debug&tp=lang&bots=7` | `(0.00, 0.74, 3.50)` | `69 / 69` | `139,022` | `180 / 180` | Đạt |
| `?debug&tp=doi-truc&bots=7` | `(0.00, 1.20, -26.50)` | `66 / 66` | `134,078` | `180 / 180` | Đạt |
| `?debug&tp=hai-dang&bots=7` | `(35.50, 0.78, 2.00)` | `70 / 70` | `113,308` | `180 / 180` | Đạt |
| `?debug&tp=cho-noi&bots=7` | `(-1.50, 0.68, 30.50)` | `74 / 74` | `125,408` | `180 / 180` | Đạt |
| `?debug&tp=dao-suong-mu&bots=7` | `(-40.50, 1.51, 4.00)` | `57 / 57` | `77,466` | `180 / 180` | Đạt |
| `?debug&tp=cho-noi&bots=7&mprace` (ô xuất phát 0) | `(3.72, 0.33, 20.69)` | `83 / 84` | `126,168` | `180 / 181` | Đạt |
| `?debug&tp=cho-noi&bots=7` (chèo tới cùng ô 0, **không** `mprace`) | `(4.00, 0.38, 20.71)` | `82 / 83` | `126,152` | `180 / 180` | Đạt (không tăng do `mprace`) |

### 3.3 Hành vi trình duyệt & hồi quy đã xác minh
- **4 trang web (`/`, `/explore`, `/ar`, `/profile`):** tải sạch, `0` lỗi console/exception, `0` ảnh thiếu `alt`, đúng `document.title` (`Vietverse | Văn hóa Việt thăng hoa`, `Vietverse | Khám Phá`, `Vietverse | Trải Nghiệm AR`, `Vietverse | Hồ Sơ Cá Nhân`).
- **`/game3d?offline` (T25 Ca 22):** ẩn `.harbor-match-btn`, tiêu đề `"Làng Bến"`, `0` lỗi console.
- **`/game3d?debug&tp=cho-noi&bots=7&mprace` (T26 Ca 16):** đặt lên thuyền tại `gridSlot(0)` `(3.72, 20.69)`, ẩn `.harbor-race-panel` solo, hiện `.vv-race-hud` (`"5"`, `"Cổng 0/10 · Còn 45 s"`); giữ `W` 1 s trong đếm ngược dịch chuyển **`0 m`**; sau đếm ngược (khi đã sở hữu `fast-oar`) tốc độ trung bình **`2.51 m/s`** (`≤ 2.8 m/s`, bỏ Mái Chèo Nhanh); qua Cổng 1 `(13, 32)` HUD cập nhật `"Cổng 1/10 · Còn 40 s"` và ghi `console.info('[mprace]', ...)`.
- **Đua solo T12 (T26 Ca 17) tại `/game3d?debug&tp=cho-noi&bots=7`:** lên thuyền tại `(8.25, 33.25)` và vượt Cổng 0 mở HUD solo `"Đua Thuyền Hoa Đăng · Cổng 0/10 · Còn lại 44 giây · Dừng đua"`; có `fast-oar` đạt tốc độ trung bình **`3.40 m/s`** (`> 2.8 m/s`).
- **Mobile touch `390×844` (DPR 2):** `scrollWidth = 390 = innerWidth` (không tràn ngang); `.vv-race-hud` (`y: 72..108`) không đè `.harbor-minimap` (`y: 324..484`) hay `.harbor-stick` (`y: 732..826`); nút đáp án `.vv-quiz .vv-quiz-opt` cao `52 px` (`≥ 44 px`), đúng lưới 2 cột và màu `#8E191B` / `#FAF7F0`.

---

## 4. Thay Đổi File Test Của QA
- Cập nhật `frontend/tests/T25-match-framework.test.mjs` (không sửa bất kỳ file nào trong `frontend/src/`):
  - Mở rộng `Ca 19b` xác minh `leave()` trong countdown/playing hủy `cancelOnDisconnect` trên `seats/{seat}` và `players/{uid}/left`.
  - Mở rộng `Ca 20b` thêm bộ đánh giá biểu thức rules Firebase RTDB nghiêm ngặt cho kịch bản host cuối rời sảnh rồi người khác gọi `open()`.
  - Mở rộng `Ca 21b` xác minh `actions.join()` sau `actions.leave()` gỡ `dismissedRef` và vào lại trận bình thường.
- Preview server (`127.0.0.1:5195`) và phiên Chrome CDP (`127.0.0.1:9338`) đã được tắt sạch trước khi kết thúc.

## 2026-12-03 12:17 (UTC+7) - T27 - Pha 11 · Online · Ghép Thẻ Đối Kháng & Hoàn Thiện An Toàn (autopilot 4 agent)

- **Quy trinh:** Architect (spec) -> QA viet test -> Builder (claude) -> QA kiem thu: PASS -> Reviewer: PASS.
- **Deploy:** Deploy kenh preview `demo-react` thanh cong: https://vvss-b7a49--demo-react-g7duiaip.web.app/game3d

### Builder (HANDOFF)
# HANDOFF — Pha 11 · lô T27

- **Phạm vi lô:** `T27` (T35 vẫn `[~]`, không làm)
- **Skill dùng:** `web` (`.claude/skills/vietverse-web/SKILL.md`)

## T27 — Hoàn thiện & an toàn online

### Tóm tắt
Đã viết bộ kiểm tĩnh rules `scripts/check-rules.mjs` (mã R01–R10, W01–W02) và siết `database.rules.json` tới **0 lỗi** (còn 1 cảnh báo `W01` vì chưa có `database.rules.legacy.json`). Đã thêm khóa `database` vào `firebase.json` (không deploy), viết bảng kiểm thử 3 tài khoản `docs/ONLINE_TEST_CHECKLIST.md`, thêm nút **Báo cáo** vào menu bạn bè trong `FriendsPanel`, và thêm cờ `--online-perf` vào `scripts/playtest-harbor.mjs`.

### File tạo / sửa
| File | Loại | Nội dung |
|---|---|---|
| `scripts/check-rules.mjs` | tạo | `checkRules(rules)`, `walkRules(node, fn, path)`, `EXPECTED_PATHS` (30 đường). Chỉ import `node:fs`, `node:path`, `node:url`. CLI chỉ chạy khi gọi trực tiếp; thoát 1 nếu có lỗi, `--strict` coi cảnh báo là lỗi. Nhánh `online/matches/$match/duel` chỉ được kiểm khi đã có. |
| `database.rules.json` | sửa | Chỉ siết rules, không đổi đường dẫn dữ liệu (chi tiết ở bảng dưới) |
| `firebase.json` | sửa | Thêm `"database": { "rules": "database.rules.json" }`, phần `hosting` giữ nguyên |
| `docs/ONLINE_TEST_CHECKLIST.md` | tạo | Mục 0 về deploy (`firebase deploy --only database`, cảnh báo `$legacy`) + 8 nhóm kiểm thử + mục 9 ánh xạ mối đe dọa → biểu thức rules. Nhóm 7 có đoạn lệnh Console mẫu, kỳ vọng `PERMISSION_DENIED`. |
| `frontend/src/components/online/FriendsPanel.jsx` | sửa | Thêm nút "Báo cáo" trong menu "…" của mỗi bạn: gọi `online.chat.report({ target, channel:'friends', text:name, reason:'other' })`. Các `actions.*` cũ giữ nguyên. |
| `scripts/playtest-harbor.mjs` | sửa | Lọc các cờ `--*` ra khỏi tham số vị trí. Nếu không có cờ thì luồng cũ chạy y hệt (chỉ thêm bộ đếm `createBuffer`/`deleteBuffer` vào script khởi tạo). Có `--online-perf` thì chạy thêm 3 bước sau luồng cũ: `verifyOnlinePerf`, `verifyOnlineMemory`, `verifyOfflineSolo`. |

`ChatPanel.jsx`, `MatchLobby.jsx`, `RemoteLabels.jsx` đã có đủ Báo cáo/Chặn nên **không sửa**.

### Các sửa trong `database.rules.json` (đường dẫn · trước → sau · lý do)
| Đường dẫn | Trước | Sau | Lý do |
|---|---|---|---|
| `online/profiles/$uid/friendCode` | `isString() && matches(...)` | thêm `length == 6` | R07 |
| `online/friendCodes/$code` | `newData.isString()` | thêm `length <= 128` | R07 |
| `online/presence/$uid/connections/$connId/at` | `isNumber()` | `isNumber() && newData.val() == now` | R06. Service đã ghi `serverTimestamp()` nên không vỡ |
| `chat/region/$region/$msg/from`, `chat/team/$team/$msg/from`, `dm/$pair/$msg/from`, `dmIndex/.../from`, `teams/$team/invites/$u/from`, `teamInbox/$uid/$team/from`, `matches/$match/result/by` | `isString() && == auth.uid` | thêm `length <= 128` | R07 |
| `online/dmIndex/$uid/$other` (biến) + con `$other2` | `$other` / `$other2: false` | biến đổi tên thành `$peer` (cập nhật `.write`); con thành `$other: { .validate: false }` | R05. Chỉ đổi tên biến rules, không đổi schema dữ liệu |
| `online/reports/$uid/$reportId/reason` | `isString() && matches` | thêm `length <= 16` | R07 |
| `online/teams/$team/leader`, `matches/$match/host` | `isString() && …exists()` | thêm `length <= 128` | R07 |
| `teams/.../members/$m/room`, `matches/$match/room`, `rewardClaims/.../room` | `isString() && matches(kp-…)` | thêm `length <= 8` | R07 |
| `lobbies/$room/$type`, `leaderboards/$type/$uid/last`, `rewardClaims/.../match` | `isString() && matches({20})` | thêm `length == 20` | R07 |
| `matches/$match/type`, `rewardClaims/.../type`, `rewardClaims/.../kind` | `isString() && matches` | thêm `length <= 8` | R07 |
| `matches/$match/phase` | `isString() && (...)` | thêm `length <= 16` | R07 |
| `matches/$match/cancelReason` | `isString() && matches` | thêm `length <= 24` | R07 |
| `matches/$match/answers/$uid/$q/at` | `isNumber()` | `isNumber() && newData.val() == now` | R06. Nút cha vốn đã kiểm `at == now` |
| `rewardClaims/.../challenge` · `day` | `isString() && matches` | thêm `length <= 48` · `length == 10` | R07 |

`$legacy` vẫn giữ vì chưa có `database.rules.legacy.json`, nên `check-rules` báo `W01` và thoát 0.

### Kết quả
- `node scripts/check-rules.mjs` → `0 lỗi · 1 cảnh báo (W01)`, **thoát 0**.
- **Test:** `node --test frontend/tests/` → **1 fail**, mọi test khác pass (gồm `P7`–`P11`, `T19`–`T34` và các ca T27 1–7, 9–12b). Ca bị đỏ là **T27 Ca 8**: lỗi nằm ở test, xem mục "Lỗi test" bên dưới.
- **Build:** `npm --prefix frontend run build` → **PASS** (0 lỗi, 780 modules, 4.59 s).

### Lỗi test (QA cần sửa) — T27 Ca 8 (R10) tự mâu thuẫn
Ca này đòi có issue R10 với `path.includes('unanchored')`, đồng thời **không** có issue R10 nào với `path.includes('anchored')`. Nhưng chuỗi `"online/unanchored/.read"` chứa chuỗi con `"anchored"`, nên hai điều kiện không thể cùng đúng với `path: string` (spec mục 1 quy định `path:string`). Bộ kiểm hoạt động đúng: nút `anchored` (`/^kp-[1-9]$/`) **không** bị báo. Đề nghị QA đổi tên khóa trong test, ví dụ `good` thay cho `anchored`, hoặc so sánh bằng `i.path.split('/').includes('anchored')`. Tôi không sửa test và không lách bằng kiểu `path` khác `string`.

### Số đo
- **Chunk trang chủ** `index-Ma5Dayx1.js`: **82.60 kB** (gzip 26.90 kB). Trước T27 cũng là 82.60 kB (LOG Pha 10), nên **T27 không làm tăng**. So với mốc trước Pha 7 (80.95 kB) là **+2.04%**, vượt tiêu chí 16 (≤ 1%). Phần tăng đến từ T28 (dữ liệu `sealCards` hiển thị trên trang chủ: 81.75 → 82.57 kB), không phải từ code online. Architect/người dùng cần quyết định có chấp nhận hay không. `index-*.css` 69.00 kB.
- `FriendsPanel-*.js` (chunk lười): 10.89 kB.
- **Draw calls / bot / offline (ca 14–15):** **chưa đo**. Builder không được mở preview server hay trình duyệt, nên QA cần chạy:
  `npm --prefix frontend run preview` + Chrome CDP rồi `node scripts/playtest-harbor.mjs <base> <port> --online-perf`.
  Lệnh sẽ in bảng Markdown "T27 · Hiệu năng 8 người", gồm 5 vùng × (0 bot, 7 bot) và `cho-noi&bots=7&mprace`, kèm bảng rò bộ nhớ và dòng kết quả `?offline`.

### Điểm QA / Reviewer cần soi kỹ
1. **Chưa chạy được `node --check scripts/playtest-harbor.mjs`** (lệnh bị chặn quyền trong phiên Builder). Cần QA chạy cả luồng cũ (không cờ) lẫn `--online-perf` để xác nhận cú pháp và hành vi.
2. **Rò bộ nhớ:** spec yêu cầu đo `gl.info.memory.geometries`, nhưng `DebugOverlay` (ngoài phạm vi) không xuất giá trị này. Tôi đo thay bằng **số GL buffer đang sống** (vá `createBuffer`/`deleteBuffer` trên context webgl2). Vòng ra/vào dùng điều hướng SPA (`.harbor-home` → `history.back()`). Ngưỡng là lần 3 ≤ lần 1 + 8 (≈ 2 geometry × 4 thuộc tính). Nếu muốn đo đúng `geometries`, cần mở task cho `DebugOverlay` thêm `data-geometries`.
3. **Bước `?offline`:** đi từ spawn → plaza → điểm trung gian `(-5,-2.6)` → gần Bàn Triện `(-8.9,-4.6)`, rồi chờ nhãn "Bàn Triện", nhấn E, chờ `#harbor-seal-title`. Tọa độ điểm trung gian/đích chưa được chạy thử trên trình duyệt. Nếu `clickGround` báo "Ground target must be on screen" hoặc bị vật cản chặn, chỉnh 2 tọa độ này. Bối cảnh V2 không còn "Cầu tre" riêng, nên tôi coi plaza + Bàn Triện là "luồng solo chính".
4. Bước `?offline` chạy trong browser context khách (chưa đăng nhập), nên điều kiện "0 frame tới `online/`" gần như chắc chắn đạt. Muốn kiểm khi đã đăng nhập phải theo bảng thủ công, nhóm 1.2.
5. `dmIndex`: đổi tên biến rules `$other` thành `$peer`. Cần soi `.write` mới: `auth.uid == $peer && root.child('online/friends/' + $uid + '/' + $peer)`.
6. Mỗi giới hạn `length` mới đều ≥ độ dài dữ liệu thật mà service ghi (uid ≤ 128, id trận 20, `kp-20` 5 ký tự, `coop-ruong-dong-tam` 19 ký tự, ngày `YYYY-MM-DD` 10 ký tự).
7. `check-rules` cũng tính R01 (kích thước) trong `checkRules()` bằng `JSON.stringify` (UTF-8). CLI kiểm thêm byte thật của file.

### Câu hỏi chờ người dùng (không chặn task)
- **Q1:** Cần `database.rules.legacy.json` (rules RTDB đang chạy trên console). Khi chưa có thì **đừng deploy** `database.rules.json`, vì khối `$legacy` cho mọi người đã đăng nhập đọc/ghi dữ liệu cũ.
- **Q2:** Có mở task chuyển email ra khỏi `players/{uid}` không?
- **Q3:** UID admin để xem báo cáo (`online/admins/{uid}: true`, tự thêm trên console).
- Có chấp nhận chunk trang chủ +2.04% so với trước Pha 7 không? Phần tăng do T28, không phải T27.

### QA (QA_REPORT)
PASS

# Báo Cáo QA (VERIFY) — Pha 11 · Hoàn Thiện & An Toàn Online (`T27`)

- **Lô kiểm thử:** Pha 11 (`T27`, `Skill: web`; `T35` đang `[~]` chờ duyệt nên không nằm trong lô) theo `BATCH_PLAN.md` và `HANDOFF.md`
- **Spec đối chiếu:** `docs/specs/T27.md`
- **Kết luận:** **PASS** — Toàn bộ **238/238** unit/integration test (gồm sửa lỗi tự mâu thuẫn ở `T27 Ca 8` và bổ sung `Ca 13`), `node scripts/check-rules.mjs` (0 lỗi, 1 cảnh báo `W01`), build production (`0` lỗi), 3 script hồi quy, `scripts/playtest-harbor.mjs` cả luồng mặc định lẫn cờ `--online-perf` (5 vùng ± 7 bot, `mprace`, rò bộ nhớ 3 vòng SPA, `?offline` qua CDP) và kiểm thử 5 trang web trên Chrome 158 headless CDP đều đạt. Không sửa bất kỳ file nào trong `frontend/src/`.

---

## 1. Kết Quả Từng Lệnh Kiểm Thử

| Lệnh | Kết quả | Chi tiết |
|---|---|---|
| `node --test frontend/tests/` | **PASS (`238/238`, `0` fail)** | 48 suites (`901 ms`). Đã sửa lỗi tự mâu thuẫn của test QA ở `T27 Ca 8` (`"online/unanchored/.read".includes("anchored")`) sang so khớp phân đoạn `path.split('/').includes(...)` và bổ sung `Ca 13` (toàn vẹn 206 biểu thức & biến `$` của `database.rules.json`, nhánh tùy chọn `duel`, payload `report` từ `FriendsPanel`). |
| `node scripts/check-rules.mjs` | **PASS (exit `0`)** | `database.rules.json` (`44,232 B` = `43.20 KB < 256 KB`) · `0` lỗi · `1` cảnh báo (`W01 $legacy` do chưa có `database.rules.legacy.json`). |
| `node scripts/check-rules.mjs --strict` | **Đúng spec (exit `1`)** | Thoát `1` khi có cảnh báo `W01`. |
| `node --check scripts/playtest-harbor.mjs` | **PASS (exit `0`)** | Cú pháp ESM hợp lệ. |
| `npm --prefix frontend run build` | **PASS (`0` lỗi)** | Vite 5.4.21, `780` modules (`4.52 s`), chỉ còn cảnh báo cũ chunk `> 500 kB` của `three`/`firebase`. |
| `node scripts/verify-t02-registry.mjs` | **PASS (exit `0`)** | 12 ô neo V1 walkable `≥ 3 m`, 7 lá bài, 3 NPC công khai (`4` tổng). |
| `node scripts/verify-t04-terrain.mjs` | **PASS (exit `0`)** | 12 ô neo V2 walkable `≥ 3 m`, Đồi Trúc 3 tầng (`4.62 m`), gầm cầu `2.93 m`, tuyến thuyền & sương mù đạt. |
| `node scripts/cards/build-deck.mjs` | **PASS (exit `0`)** | 58 lá (40 thường, 16 phép, 2 đặc biệt), `git diff --stat frontend/src/game/content/deckCards.js` rỗng. |
| `node scripts/playtest-harbor.mjs http://127.0.0.1:5195 9338` | **PASS (exit `0`)** | Luồng cũ (không cờ) chạy nguyên vẹn: GLB, emotes, Sổ cá, Đèn Lồng, 4 chu kỳ thoát/vào `/game3d` (`liveGL=0`, `activeAudio=0`), 5 vùng ngày/đêm/lễ hội `< 90` draw calls, Dấu Mực Đêm, kho báu, câu cá/đua solo, Đảo Sương Mù, Lễ hội Hồi 4, Hộ chiếu PNG `1080×1350`, bàn phím & mobile, `/minigame`, `0` lỗi WebGL/Audio hoặc exception. |
| `node scripts/playtest-harbor.mjs http://127.0.0.1:5195 9338 --online-perf` | **PASS (exit `0`)** | Đạt cả luồng cũ lẫn 3 bước T27 (`verifyOnlinePerf`, `verifyOnlineMemory`, `verifyOfflineSolo`): 5 vùng ± 7 bot đều `< 90` và chênh `+2 ≤ 3`; `cho-noi&bots=7&mprace` = `87/90` (trạng thái Lễ hội nặng nhất); rò bộ nhớ `348 → 348 → 348` GL buffers; `?offline` `0` frame/request tới `online/`, `0` exception. |
| Kiểm thử web & đo sạch ban ngày trên Chrome 158 headless CDP (`1280×800`, `vite preview` cổng `5195`) | **PASS (exit `0`)** | 5 route (`/`, `/explore`, `/ar`, `/profile`, `/game3d?offline`) tải sạch, `0` lỗi console/exception, `0` ảnh thiếu `alt`, đúng `document.title`, `0` request tới `online/` hay chunk online; 5 vùng ban ngày sạch ± 7 bot (`55–72` → `57–74`, chênh `+2`) và `mprace` = `84/90`. |

---

## 2. Số Đo & Vị Trí Đo

### 2.1 Dung Lượng Chunk Trang Chủ & Cô Lập Bundle (`frontend/dist/assets/`)
- **`index-Ma5Dayx1.js`:** `84,919 B` (`82.60 kB`, gzip `26.90 kB`), **`index-0cSqkKcz.css`:** `69,003 B` (`69.00 kB`, gzip `12.74 kB`).
- **`FriendsPanel-CAsOQwF2.js` (chunk lười):** `11,447 B` (`10.89 kB`, gzip `3.68 kB`).
- **So với trước T27 (Pha 10, `84,919 B`):** **`+0 B` (`+0.00%`)** — T27 không làm tăng chunk trang chủ.
- **Cô lập nội dung trong `index-Ma5Dayx1.js`:** xuất hiện **`0` lần** với mọi chuỗi `online/profiles`, `online/matches`, `online/coop`, `BANNED_EXACT`, `vv-chat`, `harbor-remote-label`, `DECK_CARDS`, `rooms_full`, `/assets/cards/thumb/`, `do-0`, `Nhà tù Côn Đảo`.
- **Đối chiếu tiêu chí 16 (mốc trước Pha 7 `80.95 kB`):**
  - Tổng chênh hiện tại so với trước Pha 7 là **`+2.04%`** (`80.95 → 82.60 kB`), vẫn rất thấp so với trần `≤ 20%` của kỹ năng web.
  - Theo lịch sử commit (`LOG.md` & `git log`): Pha 7–9 online chỉ tăng `+0.80 kB` (`+0.99% ≤ 1%`, `80.95 → 81.75 kB`), sau đó **T28 (Pha 6 — ngoài phạm vi online, chèn `sealCards.js` lên `HomePage`)** tăng `+852 B` (`+1.01%`, `81.75 → 82.57 kB`), Pha 10 tăng `+30 B` (`+0.035%`), và T27 tăng `0 B`. Phần vượt 1% đến từ T28, không phải từ T27 (ghi chú để Architect/người dùng xác nhận, không chặn T27).

### 2.2 Hiệu Năng 8 Người (5 Vùng ± 7 Bot & `mprace`, Chrome 158 Headless CDP `1280×800`, DPR 1)

**A. Kết quả trực tiếp từ `node scripts/playtest-harbor.mjs http://127.0.0.1:5195 9338 --online-perf`** (đo ở trạng thái nặng nhất ngay sau bước Lễ hội Hồi 4 của playtest):

| Vùng (`?debug&tp=`) | Calls 0 bot | Calls 7 bot | Chênh (`≤ 3`) | Tam giác 0 / 7 bot | FPS 0 / 7 bot | Ngưỡng `< 90` |
|---|---:|---:|---:|---:|---:|---|
| `lang` | `71` | `73` | `+2` | `149,706 / 151,694` | `180 / 180` | Đạt |
| `doi-truc` | `68` | `70` | `+2` | `144,714 / 146,702` | `180 / 180` | Đạt |
| `hai-dang` | `73` | `75` | `+2` | `123,988 / 125,976` | `180 / 180` | Đạt |
| `cho-noi` | `75` | `77` | `+2` | `135,852 / 137,840` | `180 / 180` | Đạt |
| `dao-suong-mu` | `59` | `61` | `+2` | `87,982 / 89,970` | `180 / 180` | Đạt |
| `cho-noi · bots=7 · mprace` | — | **`87`** | — | `138,624` | `180` | Đạt |

**B. Đo đối chiếu trạng thái ban ngày sạch (localStorage trống, chưa bật Lễ hội):**

| Vùng (`?debug&tp=`) | Tọa độ đo `(x, y, z)` | Calls 0 bot | Calls 7 bot | Chênh (`≤ 3`) | Tam giác 0 / 7 bot | FPS 0 / 7 bot | Ngưỡng `< 90` |
|---|---|---:|---:|---:|---:|---:|---|
| `lang` | `(0.0, 0.74, 3.5)` | `67` | `69` | `+2` | `137,034 / 139,022` | `180 / 180` | Đạt |
| `doi-truc` | `(0.0, 1.20, -26.5)` | `64` | `66` | `+2` | `132,090 / 134,078` | `180 / 180` | Đạt |
| `hai-dang` | `(35.5, 0.78, 2.0)` | `68` | `70` | `+2` | `111,320 / 113,308` | `180 / 180` | Đạt |
| `cho-noi` | `(-1.5, 0.68, 30.5)` | `72` | `74` | `+2` | `123,420 / 125,408` | `180 / 180` | Đạt |
| `dao-suong-mu` | `(-40.5, 1.51, 4.0)` | `55` | `57` | `+2` | `75,478 / 77,466` | `180 / 180` | Đạt |
| `cho-noi · bots=7 · mprace` | `(3.7, 0.36, 20.7)` | — | **`84`** | — | `126,192` | `180` | Đạt |

### 2.3 Rò Bộ Nhớ GPU (3 Vòng Ra/Vào SPA `/game3d?debug&bots=7` → `/` → `history.back()`)
- Vòng 1: `liveBuffers = 348`, `calls = 73`, `liveGL = 1`
- Vòng 2: `liveBuffers = 348`, `calls = 73`, `liveGL = 1` (về `/` hạ `liveGL = 0`)
- Vòng 3: `liveBuffers = 348`, `calls = 73`, `liveGL = 1`
- **Chênh lệch lần 3 − lần 1 = `0`** (`≤ +8`), `0` lỗi WebGL/Audio khi ra/vào nhiều lần.

### 2.4 Chế Độ `?offline` & Kiểm Thử Trang Web (`Skill: web`)
- **Bước `?offline` trong `playtest-harbor.mjs --online-perf`:** đi từ spawn → Quảng trường Trống Đồng (`plaza`) → điểm trung gian `(-5, -2.6)` → Bàn Triện `(-8.9, -4.6)`, nhấn `E` mở `#harbor-seal-title` ("Bàn Triện") và đóng bằng `Esc` sạch sẽ; **`0` frame WebSocket / HTTP request tới `online/`**, **`0` `Runtime.exceptionThrown`**.
- **Kiểm thử 5 route web trên Chrome headless CDP (`1280×800`):**

| Route | `document.title` | `<img>` thiếu `alt` | Tràn ngang (`overflowX`) | Request `online/` / chunk online | Lỗi Console / Exception |
|---|---|---:|---|---:|---:|
| `/` | `Vietverse \| Văn hóa Việt thăng hoa` | `0 / 13` | `false` | `0` | `0 / 0` |
| `/explore` | `Vietverse \| Khám Phá` | `0 / 2` | `false` | `0` | `0 / 0` |
| `/ar` | `Vietverse \| Trải Nghiệm AR` | `0 / 0` | `false` | `0` | `0 / 0` |
| `/profile` | `Vietverse \| Hồ Sơ Cá Nhân` | `0 / 1` | `false` | `0` | `0 / 0` |
| `/game3d?offline` | `Bến Vạn Sắc · Vietverse` | `0 / 1` | `false` | `0` | `0 / 0` |

### 2.5 Rà Soát Rules, An Toàn UI & Checklist
- **`database.rules.json` (`44,232 B`):** toàn bộ **206** biểu thức `.read`/`.write`/`.validate` dưới `rules.online` có cú pháp hợp lệ và **0 biến `$` chưa khai báo** (đã xác minh đổi tên `$other → $peer` ở `online/dmIndex/$uid/$peer` và giữ nguyên tương thích với `presenceService.setActivity` cập nhật từng khóa con `playing`/`roomId` mà không kích hoạt lại `at/.validate`).
- **4 giao diện Báo cáo/Chặn:** `FriendsPanel.jsx` (nút "Báo cáo" mới gọi `online.chat.report({ target, channel:'friends', text, reason:'other' })`, bản ghi khớp 6 trường bắt buộc trong rules), `ChatPanel.jsx`, `RemoteLabels.jsx`, `MatchLobby.jsx` đều có đủ cả hai nút và lời gọi tương ứng.
- **`firebase.json`:** có `"database": { "rules": "database.rules.json" }` và giữ nguyên cấu hình `hosting` (`frontend/dist`, SPA rewrite `/index.html`, headers CORS `glb|gltf|mind`).
- **`docs/ONLINE_TEST_CHECKLIST.md`:** có đủ mục 0 (hướng dẫn `firebase deploy --only database`, cảnh báo chưa deploy khi còn `$legacy`), 8 nhóm kiểm thử 3 tài khoản (gồm đoạn lệnh Console mẫu ở mục 7 kỳ vọng `PERMISSION_DENIED`) và mục 9 ánh xạ đủ các mối đe dọa trong `docs/ONLINE_DESIGN.md` sang biểu thức rules thực tế.

---

## 3. Ghi Chú Không Chặn (Cho Reviewer / Architect / Người Dùng)
1. **Đo rò bộ nhớ trong `scripts/playtest-harbor.mjs`:** do `DebugOverlay` (ngoài phạm vi T27) không xuất `gl.info.memory.geometries`, Builder đo bằng bộ đếm GL buffer sống (`createBuffer`/`deleteBuffer`) trên context WebGL2 (`348 → 348 → 348`). Nếu muốn đo trực tiếp `geometries`, có thể mở task nhỏ bổ sung `data-geometries` vào `DebugOverlay`.
2. **Thứ tự trạng thái khi chạy `--online-perf`:** `verifyOnlinePerf()` chạy sau bước Lễ hội Hồi 4 (nên đo ở trạng thái Lễ hội nặng hơn: `cho-noi&bots=7&mprace` = `87/90`), vừa là phép đo worst-case chặt hơn (vẫn `< 90`), vừa cần lưu ý khi so sánh với bảng đo ban ngày sạch (`84/90`).
3. **Chunk trang chủ +2.04% so với mốc trước Pha 7:** phần tăng `+1.01%` (`+852 B`) đến từ T28 (`sealCards.js` trên `HomePage`), không phải từ code online hay T27 (`+0 B`).
4. **3 câu hỏi chờ người dùng (từ spec mục 8 & HANDOFF):** chưa có `database.rules.legacy.json` nên **chưa được deploy** `database.rules.json` (còn `$legacy`, `W01`), cân nhắc tách email khỏi `players/{uid}`, và tự gán `online/admins/{uid}: true` trên Firebase Console.

---

## 4. Thay Đổi File Test & Dọn Dẹp Môi Trường Của QA
- Cập nhật `frontend/tests/T27-online-security-hardening.test.mjs` (không sửa bất kỳ file nào trong `frontend/src/`):
  - Sửa assertion `Ca 8` (R10) dùng `i.path.split('/').includes(...)` để tránh khớp nhầm chuỗi con `"anchored"` bên trong `"online/unanchored/.read"`.
  - Bổ sung `Ca 13` xác minh toàn vẹn biến `$` cho toàn bộ 206 biểu thức `rules.online`, nhánh `online/dmIndex/$uid/$peer`, nhánh tùy chọn `online/matches/$match/duel` trong `check-rules.mjs` và payload báo cáo của `FriendsPanel.jsx`.
- Preview server (`127.0.0.1:5195`) và phiên Chrome headless CDP (`127.0.0.1:9338`) đã được tắt sạch (`PORT_5195=False`, `PORT_9338=False`, không còn tác vụ nền).

## 2026-12-03 13:15 (UTC+7) - T35 - Pha 11 · Online · Ghép Thẻ Đối Kháng & Hoàn Thiện An Toàn (autopilot 4 agent)

- **Quy trinh:** Architect (spec) -> QA viet test -> Builder (claude) -> QA kiem thu: PASS -> Reviewer: PASS.
- **Deploy:** Deploy kenh preview `demo-react` thanh cong: https://vvss-b7a49--demo-react-g7duiaip.web.app/game3d

### Builder (HANDOFF)
# HANDOFF — Builder · Pha 11 · Vòng sửa lỗi (QA FAIL + Review FAIL)

- **Phạm vi lô:** `T35`
- **Skill đã dùng:** `vietverse-web` (task ghi `Skill: web`)
- **Vòng này chỉ sửa lỗi nêu trong `QA_REPORT.md` / `REVIEW.md`.** Chỉ sửa đúng một file: `frontend/src/components/online/CardDuelGame.jsx`. Không sửa test, spec, rules, `matchService.js`.
- Mô tả đầy đủ của T35 (file tạo/sửa ở vòng đầu, các chỗ lệch spec có chủ ý) giữ nguyên như HANDOFF trước: `cardDuel.js`, `CardDuelGame.jsx/.css`, `matchMachine.js`, `matchService.js`, `useMatch.js`, `MatchLobby.jsx`, `GameRoute.jsx`, `database.rules.json`.

## Lỗi đã sửa

### CHẶN
1. **Mặt úp chung bị lấy nhầm `do-0-back.webp` (Ca 13).**
   `COMMON_BACK = DECK_CARDS.find((c) => c && c.type !== 'thuong' && c.backThumb)?.backThumb || ''` → ra `/assets/cards/thumb/back.webp` (mặt lưng chung, không in mô tả). Vẫn lấy từ `DECK_CARDS`, không viết cứng đường dẫn.
2. **Bấm lại lá thứ nhất để úp miễn phí, xem trộm cả bàn (Ca 14).**
   `pickCard`: `if (firstSel === i) return;` (bỏ `setSel(null)`), nút đang chọn bị khóa: `disabled={!canPick || owner !== undefined || firstSel === i}` (giữ `aria-pressed`). Lá thứ nhất đã lật chỉ được úp lại khi bàn đổi (`stN` đổi) hoặc sau khi gửi nước.

### NÊN SỬA / GỢI Ý (chỉ phần nằm trong `CardDuelGame.jsx`)
3. **Lệch mốc 20 s giữa UI và rules:** nút "Bỏ qua lượt đối thủ" tính từ `passSince = max(st.turnSince, match.duel.turn.at)` (rules kiểm `duel/turn/at <= now - 20000`). Đồng hồ "Lượt … · N s" vẫn tính theo `st.turnSince` như cũ.
4. **`note` lỗi bị kẹt:** `setNote('')` trong `useEffect` theo `stN` và khi chọn lá thứ nhất.
5. **setState sau unmount:** `mountedRef` (useRef + cleanup), `.catch`/`.finally` của `send()` bỏ qua khi đã unmount.
6. **Trùng dòng "Bạn đang xem trận này.":** bỏ dòng ở `CardDuelGame.jsx`; `MatchLobby.jsx` vẫn hiển thị.

## Kết quả
- **Test:** `node --test frontend/tests/` → **253/253 PASS** (gồm Ca 13, Ca 14 của QA; không sửa test).
- **Build:** `npm --prefix frontend run build` → **PASS** (0 lỗi; chỉ còn cảnh báo cũ chunk > 500 kB của three/firebase).
- `graphify update .` đã chạy.

## Số đo (web)
- Chunk trang chủ `index-*.js`: **82.60 kB** (gzip 26.90 kB), không đổi so với vòng trước (`+0 B` về dung lượng; hash đổi do chunk con đổi).
- `CardDuelGame-*.js`: 4.32 kB → **4.51 kB** (gzip 2.45 kB) · `.css` 1.96 kB không đổi · `cardDuel-*.js` 3.55 kB không đổi.
- DOM thuần trong panel → draw call cảnh 3D không đổi.

## Điểm QA / Reviewer cần soi kỹ
1. Trên trình duyệt: 12 ô úp phải có `src = /assets/cards/thumb/back.webp`; bấm lại ô đã lật không còn úp lại (nút bị `disabled`), `duel/moves` không đổi.
2. `match.duel.turn.at` trên memoryStore: nếu là số thì nút "Bỏ qua" hiện chậm hơn mốc `moves/{n}.at` thêm 1 RTT; nếu không phải số (placeholder) thì `Number(...) || 0` rơi về `st.turnSince` như cũ.
3. Chưa sửa phía `matchService.submitDuelMove` (pre-check `validateMove` vẫn dùng `turnSince`). Vì UI đã chờ theo mốc muộn hơn nên đường bấm nút bình thường không bị rules từ chối. Gọi thẳng service sớm hơn mốc `turn.at` thì vẫn có thể gặp `PERMISSION_DENIED`, nhưng ngoài phạm vi lỗi được nêu.
4. Rules vẫn chưa chạy trên emulator (chỉ kiểm tĩnh `check-rules`).

### QA (QA_REPORT)
PASS

# Báo Cáo QA (VERIFY · Vòng 2 Sau Sửa Lỗi) — Pha 11 · T35 (Minigame Ghép Thẻ Đối Kháng 2 Người)

- **Lô kiểm thử:** `T35` (`Skill: web`) theo `BATCH_PLAN.md`, `HANDOFF.md` và `docs/specs/T35.md` (mục 1–6 & **mục 8 đã chốt**).
- **Kết luận:** **PASS** — Toàn bộ **2 lỗi chặn** (`Ca 13` mặt úp chung `do-0-back.webp`, `Ca 14` lật trộm lá thứ nhất bằng bấm lại) và **4 điểm cải thiện** (`passSince` đồng bộ mốc 20 s với rules `duel/turn/at`, tự xóa `note` khi đổi bàn/chọn lá mới, chống `setState` sau unmount bằng `mountedRef`, bỏ dòng trùng `"Bạn đang xem trận này."`) trong `frontend/src/components/online/CardDuelGame.jsx` đã được xác minh đạt trên cả unit/integration test (`253/253 PASS`) lẫn trình duyệt Chrome headless CDP (2 người chơi + người xem + mobile `390×844`). Build production 0 lỗi, chunk trang chủ tăng `+0 B`, rules tĩnh 0 lỗi, 5 route web 0 lỗi console, hiệu năng 3D 5 vùng ± 7 bot & `mprace` đều `< 90` draw calls, không rò GPU buffer.

---

## 1. Xác Minh Các Lỗi Đã Sửa Từ Vòng 1

1. **Lỗi chặn 1 (`Ca 13`) — Mặt úp chung sạch `/assets/cards/thumb/back.webp`: ĐÃ SỬA & ĐẠT**
   - `CardDuelGame.jsx:32` chọn `DECK_CARDS.find((c) => c && c.type !== 'thuong' && c.backThumb)?.backThumb || ''` → trả đúng `/assets/cards/thumb/back.webp` (không dính `do-0-back.webp` / Nhà tù Côn Đảo).
   - Xác minh trên Chrome CDP (`1280×800` & `390×844`): cả 12 ô úp của 2 người chơi đều tải thành công `src = /assets/cards/thumb/back.webp` (`400×600`, `allLoaded: true`, `loading="lazy"`, `decoding="async"`, `alt="Mặt sau lá bài"`).
2. **Lỗi chặn 2 (`Ca 14`) — Chống xem trộm bàn khi bấm lại lá thứ nhất: ĐÃ SỬA & ĐẠT**
   - `CardDuelGame.jsx:118` giữ nguyên lá đang chọn (`if (firstSel === i) return;`) và dòng `158` khóa nút đang chọn (`disabled={!canPick || owner !== undefined || firstSel === i}`, giữ `aria-pressed={firstSel === i}`).
   - Xác minh trên Chrome CDP: người đi trước bấm ô `0` → lật `/assets/cards/thumb/vang-8.webp`, `disabled: true`, `aria-pressed: "true"`; bấm lại ô `0` không úp lại (`stillRevealed: true`), `duel/moves` vẫn rỗng (`movesStillEmpty: true`).
3. **Đồng bộ mốc 20 s nút "Bỏ qua lượt đối thủ" với rules (`CardDuelGame.jsx:88`):**
   - Xác minh trên Chrome CDP với `duel/turn/at = moves[3].at + 1500 ms`: ở `moves[3].at + 20.2 s` (trước `turn.at + 20 s`) nút **chưa** hiện (`passBtnTooEarly: false`); sau `turn.at + 20.2 s` nút **hiện** (`passBtnAppeared: true`), bấm chuyển lượt thành công (`turnAfterPass: "uidA"`).
4. **Tự xóa thông báo lỗi `note` (`CardDuelGame.jsx:70-73, 113`):**
   - Xác minh trên Chrome CDP: sau lỗi `stale_index` (`"Bàn vừa thay đổi, chọn lại nhé."`), chọn lá thứ nhất lập tức xóa `note` → hiện `"Lượt của bạn · 20 s · chọn lá thứ hai"`; khi bàn đổi `stN` cũng tự xóa `note` → hiện `"Lượt của Bình · 19 s"`.
5. **Chống `setState` sau unmount (`CardDuelGame.jsx:49-56, 99-107`):**
   - Xác minh trên Chrome CDP: unmount `CardDuelGame` khi `submitDuelMove` đang pending rồi reject `stale_index` → `0` console error / `0` exception.
6. **Không còn trùng dòng `"Bạn đang xem trận này."` (`MatchLobby.jsx:179`):**
   - Xác minh trên Chrome CDP ở vai người xem (`uidC`, `!inRoster`): `watchingLineCount: 1`, cả 12 ô bài đều `disabled: true`.

---

## 2. Kết Quả Từng Lệnh Kiểm Thử

| Lệnh | Kết quả | Chi tiết |
|---|---|---|
| `node --test frontend/tests/` | **PASS (`253/253`, `0` fail)** | `51` suites (`834.6 ms`): đủ `Ca 1`–`Ca 14` của `T35-card-duel.test.mjs` và toàn bộ hồi quy Pha 7–11 đều xanh. |
| `npm --prefix frontend run build` | **PASS (`0` lỗi)** | Vite `5.4.21`, `783` modules (`3.29 s`), chỉ còn cảnh báo cũ chunk > 500 kB (`three`/`firebase`). |
| `node scripts/check-rules.mjs` | **PASS (exit `0`)** | `database.rules.json` · **0 lỗi** · 1 cảnh báo cũ `W01` (`$legacy`). |
| `node scripts/verify-t02-registry.mjs` | **PASS (exit `0`)** | 12 ô neo V1 walkable `≥ 3 m`, 7 lá bài, 3 NPC công khai (`4` tổng). |
| `node scripts/verify-t04-terrain.mjs` | **PASS (exit `0`)** | 12 ô neo V2 walkable `≥ 3 m`, Đồi Trúc 3 tầng (`1.20 → 2.68 → 4.62 m`), gầm cầu `2.93 m`, tuyến thuyền & sương mù đạt. |
| `node scripts/cards/build-deck.mjs` | **PASS (exit `0`)** | 58 lá (`40` thường, `16` phép, `2` đặc biệt), `git diff --stat frontend/src/game/content/deckCards.js` rỗng (`deckCardsDiffEmpty=True`). |
| Kiểm thử tương tác 2 người + người xem + mobile `MatchLobby` & `CardDuelGame` (Chrome CDP trên `memoryStore`, `1280×800` & `390×844`) | **PASS (`0` lỗi)** | Sảnh → 2/2 sẵn sàng → tự bắt đầu → 12 ô mặt úp `/assets/cards/thumb/back.webp` (`400×600`) → khóa bấm lại lá 1 → trúng cặp giữ lượt & đồng bộ điểm → trượt lộ 1,2 s cả hai màn rồi úp lại → mốc `passSince` 20 s khớp `duel/turn/at` → hòa 3–3 cả hai hạng `1` & nhận `+15 Xu · +10 EXP` → người xem chỉ 1 dòng trạng thái → xóa `note` & unmount an toàn → mobile 3×4 ô `96 × 134.4 px`, `0` lỗi console/exception. |
| Kiểm thử web 5 route trên `vite preview` (`http://127.0.0.1:5195`, Chrome CDP `1280×800`) | **PASS (`0` lỗi)** | `/`, `/explore`, `/ar`, `/profile`, `/game3d?offline`: `0` console error/exception, `0` ảnh thiếu `alt` (riêng `rong-lac-hong.jpg` ở `/game3d` là ảnh trang trí có `alt=""` hợp lệ), `0` ảnh vỡ, `0` tràn ngang, `0` request `online/` hay chunk `CardDuel*`. |
| `node scripts/playtest-harbor.mjs http://127.0.0.1:5195 9338 --online-perf` | **PASS (exit `0`)** | Toàn bộ hồi quy 3D, 4 chu kỳ vào/ra `/game3d` (`0` lỗi WebGL/Audio), 5 vùng ngày/đêm/lễ hội ± 7 bot & `mprace` đều `< 90` draw calls, rò bộ nhớ `348 → 348 → 348`, `?offline` `0` frame/request `online/`. |

---

## 3. Số Đo & Vị Trí Đo

### 3.1 Dung lượng chunk & cô lập bundle (`frontend/dist/assets/`)
- **Trang chủ `index-BQDPAcp3.js`:** **`84,919 B`** (`82.60 kB`, gzip `26.90 kB`). So với trước T35 (`84,919 B` sau T27): **`+0 B` (`+0.00%`)**, đạt trần `≤ 20%`.
- **Cô lập nội dung `index-BQDPAcp3.js`:** `hasDo0 = False`, `hasCardThumb = False`, `hasCardDuel = False`.
- **Ảnh mặt lưng chung:** `frontend/public/assets/cards/thumb/back.webp` (`True`) và `frontend/dist/assets/cards/thumb/back.webp` (`True`).
- **Chunk lazy của T35:**
  - `CardDuelGame-PGISFyWI.js`: `4,721 B` (`4.51 kB`, gzip `2.45 kB`)
  - `CardDuelGame-CqOdTvTz.css`: `1,960 B` (`1.96 kB`, gzip `0.84 kB`)
  - `cardDuel-CjazNnaR.js`: `3,548 B` (`3.55 kB`, gzip `1.70 kB`)
  - `MatchLobby-BlTojdqd.js`: `10,686 B` (`10.19 kB`, gzip `3.90 kB`)

### 3.2 Kiểm thử 5 route web (`http://127.0.0.1:5195`, Chrome headless CDP `1280×800`)

| Route | `document.title` | `<img>` (thiếu `alt` / vỡ) | Tràn ngang (`scrollWidth / innerWidth`) | Request `online/` hoặc `CardDuel*` | Console error / Exception |
|---|---|---:|---|---:|---:|
| `/` | `Vietverse \| Văn hóa Việt thăng hoa` | `13` (`0` / `0`) | `false` (`1274 / 1280`) | `0` | `0` / `0` |
| `/explore` | `Vietverse \| Khám Phá` | `2` (`0` / `0`) | `false` (`1280 / 1280`) | `0` | `0` / `0` |
| `/ar` | `Vietverse \| Trải Nghiệm AR` | `0` (`0` / `0`) | `false` (`1280 / 1280`) | `0` | `0` / `0` |
| `/profile` | `Vietverse \| Hồ Sơ Cá Nhân` | `1` (`0` / `0`) | `false` (`1280 / 1280`) | `0` | `0` / `0` |
| `/game3d?offline` | `Bến Vạn Sắc · Vietverse` | `1` (`0` / `0`) | `false` (`1280 / 1280`) | `0` | `0` / `0` |

### 3.3 Bố cục `CardDuelGame` trên mobile `390×844` (DPR 2, Chrome CDP)
- Lưới: **`3` cột**, **`12` ô** (`3×4`).
- Kích thước mỗi ô `.vv-duel-tile`: **`96 × 134.4 px`** (`≥ 64 px`), chiều rộng panel `366 px`, `panelOverflowX: false`, `pageOverflowX: false`.
- Ảnh: `allImgsLoaded: true` (`400×600`, `loading="lazy"`, `decoding="async"`, có `alt`), toàn bộ mặt úp dùng đúng `/assets/cards/thumb/back.webp`.

### 3.4 Hiệu năng 3D & hồi quy 5 vùng (`playtest-harbor.mjs --online-perf`, `http://127.0.0.1:5195`, `1280×800`, DPR 1)

| Vùng (`?debug&tp=`) | Tọa độ `(x, y, z)` | Ngày sạch (calls / tri / FPS) | Đêm (calls / tri) | Lễ hội 0 bot / 7 bot (calls, chênh) | Tam giác 0 / 7 bot | FPS 0 / 7 bot | Ngưỡng `< 90` |
|---|---|---|---:|---|---:|---:|---|
| `lang` | `(0.0, 0.74, 3.5)` | `67 / 137,034 / 180` (`avg 163`) | `68 / 137,234` | `71 / 73 (+2)` | `149,706 / 151,694` | `180 / 180` | Đạt |
| `doi-truc` | `(0.0, 1.20, -26.5)` | `64 / 132,090 / 180` (`avg 177`) | `65 / 132,290` | `68 / 70 (+2)` | `144,714 / 146,702` | `180 / 180` | Đạt |
| `hai-dang` | `(35.5, 0.78, 2.0)` | `68 / 111,320 / 180` (`avg 179`) | `70 / 111,522` | `73 / 75 (+2)` | `123,988 / 125,976` | `180 / 180` | Đạt |
| `cho-noi` | `(-1.5, 0.68, 30.5)` | `72 / 123,420 / 180` (`avg 180`) | `74 / 123,622` | `75 / 77 (+2)` | `135,852 / 137,840` | `180 / 180` | Đạt |
| `dao-suong-mu` | `(-40.5, 1.51, 4.0)` | `55 / 75,478 / 180` (`avg 180`) | `56 / 75,678` | `59 / 61 (+2)` | `87,982 / 89,970` | `180 / 180` | Đạt |
| `cho-noi · bots=7 · mprace` | — | — | — | **`87`** | `138,624` | `180` | Đạt |

- **Lễ hội ban đêm (`Festival active · night`):** `lang: 73`, `doi-truc: 70`, `hai-dang: 75` (`peak 76`), `cho-noi: 78`, `dao-suong-mu: 61` (tất cả `180 FPS`, `< 90`).
- **Rò bộ nhớ GPU (3 vòng ra/vào `/game3d?debug&bots=7`):** `liveBuffers = 348 → 348 → 348` (chênh `0`), `calls = 73`, `0` lỗi WebGL/Audio.
- **Chế độ `?offline`:** `0` frame/request tới `online/`, `0` exception.

---

## 4. Ghi Chú & Dọn Dẹp
- **Không sửa bất kỳ file nào** trong `frontend/src/`, `TASKS.md`, `LOG.md`, `HANDOFF.md` hay `docs/specs/`; không chạy lệnh git ghi hay deploy.
- Lưu ý cũ đã ghi nhận từ `HANDOFF.md` (không chặn): `database.rules.json` chưa chạy Firebase RTDB emulator (chỉ kiểm tĩnh `check-rules` 0 lỗi); gọi thẳng `matchService.submitDuelMove({ pass: true })` sớm hơn `duel/turn/at + 20 s` trong khoảng chênh 1 RTT có thể gặp `PERMISSION_DENIED` trên RTDB thật, nhưng luồng UI bình thường đã đồng bộ theo `passSince = max(st.turnSince, match.duel.turn.at)`.
- Toàn bộ tiến trình preview (`5195`), dev (`5196`) và Chrome headless CDP (`9338`) đã tắt sạch (`listeningPorts=` rỗng) và xóa thư mục profile tạm.

## 2026-12-04 13:15 (UTC+7) · Online dự thi và T36–T49

- Chuyển autopilot sang một phiên Codex phụ trách spec, code, kiểm thử và tự rà. Lệnh khởi chạy và lịch dùng chung `orchestrator.ps1`. Đã kiểm cú pháp PowerShell và nhánh không có task. Kênh ntfy hiện có đã nhận các thông báo thử.
- `RemotePlayers.jsx` và `remoteAvatar.js` gộp mesh từ hai model áo dài theo dáng người. Hồ sơ công khai đồng bộ dáng, áo và nón qua `useRoom.js`. Ba lô WebGL gồm hai dáng và thuyền. Sửa va chạm khi giữ ghế cùng lúc và quyền đăng ký dọn người chơi quiz khi mất kết nối.
- Tạo Firebase `vietverse-benvansac-demo`, web app và RTDB tại `asia-southeast1`. Build chế độ competition trỏ về database này. Rules bảo vệ `players/{uid}` và giữ bản cũ để đối chiếu. [Cấu hình dự thi](docs/FIREBASE_COMPETITION.md)
- Pha 12–16 có nhập môn, ghim mục tiêu, Túi Hành Lý, huy hiệu trên Hộ chiếu, việc hằng ngày, Sổ Tay Bản Sắc, chế độ Tiết kiệm, nhạc Web Audio, tải theo nhu cầu, ba người kể chuyện và tuyến demo. [Hồ sơ và 10 ảnh](docs/SUBMISSION.md)

### Kiểm thử

- `node --test "frontend/tests/*.test.mjs"` đạt **264/264**. `node scripts/check-rules.mjs --strict` đạt **0 lỗi, 0 cảnh báo**.
- Firebase Auth và RTDB emulator ở ba danh tính chạy qua quyền lưu riêng, hồ sơ công khai, kết bạn, chat vùng và tin riêng, quyền vào đội, vào phòng đồng thời, cập nhật vị trí, rời phòng và quiz countdown. Hai phiên trình duyệt cùng phòng ở Làng Bến hiển thị nhân vật của nhau ở **67 draw calls / 141.900 tam giác**.
- Hai build mặc định và competition qua kiểm tra. Chunk vỏ `GameRoute` giảm từ 245,63 kB ở build đầu phiên còn 111,94 kB. Cảnh `Voyage` là chunk tải kế tiếp 116,56 kB. Vite còn cảnh báo kích thước ở `three.module` (688,14 kB) và `vendor-firebase` (638,96 kB). Đây là các phụ thuộc tải khi dựng cảnh hoặc dùng Firebase.
- OhMyGame ở 390 × 844 kiểm ghim mục tiêu, Túi Hành Lý, nút Bỏ qua và xem trước Hộ chiếu 1080 × 1350. Demo chạy từ đào rương tới Lễ hội trong **31 giây**, với **76 calls / 147.500 tam giác** tại quảng trường, 0 lỗi console. Nút Đặt lại chạy được. 10 ảnh JPG đã kiểm tra bằng mắt, có kích thước 1920 × 1080 và từng ảnh dưới 5 MB.
- Android thật còn chờ đo FPS. Lệnh khởi động Chrome CDP riêng bị môi trường thực thi chặn. Lượt browser QA dùng OhMyGame. Đăng nhập Google và phát hành Hosting/rules của project dự thi thuộc bước kích hoạt của chủ dự án.

### Hiệu năng preview

Mỗi ô là draw calls / nghìn tam giác. Đo 1280 × 800 tại các điểm `?debug&tp=`. FPS quan sát trong phiên preview từ 2 đến 4.

| Điểm đo | Ngày | Đêm | Lễ hội | Tiết kiệm | Giảm tam giác |
| --- | ---: | ---: | ---: | ---: | ---: |
| Làng Bến (0,0 · 0,7 · 3,5) | 67 / 137,0 | 68 / 137,2 | 70 / 149,9 | 67 / 82,4 | 39,9% |
| Đồi Trúc (0,0 · 1,2 · −26,5) | 64 / 132,1 | 65 / 132,3 | 67 / 144,9 | 64 / 77,4 | 41,4% |
| Hải Đăng Đông (35,5 · 0,8 · 2,0) | 68 / 111,3 | 70 / 111,5 | 71 / 124,2 | 68 / 73,2 | 34,2% |
| Chợ Nổi Nam (−1,5 · 0,7 · 30,5) | 72 / 123,4 | 74 / 123,6 | 74 / 136,1 | 72 / 85,3 | 30,9% |
| Đảo Sương Mù (−40,5 · 1,5 · 4,0) | 55 / 75,5 | 56 / 75,7 | 58 / 88,2 | 55 / 43,7 | 42,1% |

Ở `cho-noi&bots=7&mprace`, thuyền đua tại điểm xuất phát (3,7 · 0,4 · 20,7) đo **84 calls / 166.400 tam giác**.

## 2026-12-08 (UTC+7) · Sảnh Hội Làng & 4 trò chơi dân gian

- Nút **Sảnh Hội Làng** trên HUD `/game3d` mở một cảnh riêng (`frontend/src/game/folk/`). Canvas đảo dừng khung hình (`frameloop="never"`) trong lúc ở sảnh. Kết nối phòng online, bạn bè, chat vùng và nhãn người chơi vẫn dùng chung. Rời sảnh thì tư thế ngoài đảo được trả lại.
- Tọa độ đồng bộ của sảnh đặt quanh (70, 70). Điểm này nằm trong `WORLD_LIMIT`/rules (±80) và cách mọi đảo hơn 45 m (`HIDE_DIST`), nên người ở đảo và người ở sảnh không thấy nhau sai chỗ. `RemotePlayers` có thêm prop `heightAt` để vẽ người chơi khác trên sân phẳng.
- 4 bệ đá: đứng yên 5 giây thì truyền tống. Mỗi trò có thẻ luật chơi, kết quả và kỷ lục cục bộ. Thắng thì nhận +15 Xu, +20 EXP mỗi trò mỗi ngày qua `grantOnlineReward`, có thêm tham số `title` cho thông báo.
  - **Ô Ăn Quan**: bàn cờ khổng lồ. Mở màn đứng trong bàn, vào trận thì camera nhìn từ trên xuống, màn dọc tự xoay bàn. Chọn ô và hướng, sỏi được thảy từng viên. Đối thủ là AI tham lam 2 lớp. Luật đủ phần bốc rải tiếp, ăn chuỗi, mất lượt, rải lại khi hết sỏi (có vay) và tàn cuộc.
  - **Đánh Khăng**: kim lực để hất khăng, vùng sáng để canh lúc đánh, đo quãng bay bằng số lần dài gậy. Chơi 3 lượt để vượt điểm của dân làng.
  - **Bịt Mắt Bắt Dê**: sân tối, chỉ thấy quanh chân. Bốn bạn có tiếng riêng, âm thanh có định vị trái/phải và vòng sóng âm. Bắt được thì đoán tên. Thời gian 60 giây.
  - **Rồng Rắn Lên Mây**: đối đáp đồng dao rồi đuổi bắt khúc đuôi trong 45 giây. Người đầu chặn và cả đoàn bám theo nhau.
- Logic thuần: `folkGames.js`, `oAnQuan.js`, `danhKhang.js`, `rongRan.js`, `bitMat.js`. Âm thanh Web Audio tổng hợp, không tải file.

### Kiểm thử

- `node --test "frontend/tests/*.test.mjs"` đạt **287/287**, trong đó `folk-games.test.mjs` có 23 test mới. Test phát lại toàn bộ sự kiện Ô Ăn Quan trên 40 ván AI-vs-AI, bảo toàn số sỏi và ván luôn kết thúc. Rồng Rắn: đứng yên thì không bắt được, bot vòng tránh thắng ≥ 10/20 hạt giống.
- `npm --prefix frontend run build` qua, 0 lỗi.
- Chrome headless (CDP, SwiftShader) ở 1280×800 và 412×860 với `?offline&debug&bots=3` đi hết một vòng. Vào sảnh, đi tới từng bệ, đứng 5 giây, mở luật, chơi, về sảnh, về Làng Bến. 0 lỗi console. Một cú đánh khăng đúng nhịp ra "Tuyệt đỉnh! 20 gậy". Ô Ăn Quan rải và AI đáp đúng.
- Draw calls ngoài đảo không đổi. Lúc mở sảnh, Canvas đảo không vẽ.
- Ghi chú: trong trò chơi, người chơi đấu với AI. Người khác trong phòng thấy bạn đứng ở bệ trò đó. Chơi nhiều người trong từng trò là bước sau.

## 2026-12-08 16:55 (UTC+7) — Nâng cấp Trung tâm Điều khiển HUD (PC & Mobile), Hải Đồ tương tác bên trái, Sổ Hành Trình dạng sách (Tab) & Trang Cài Đặt (Esc / bánh răng)

- **Tóm tắt:**
  - Chuyển bản đồ nhỏ (`MinimapHud.jsx`) sang góc **trên trái** kèm nút thu phóng trực tiếp (`+`/`−`), theo dõi nhân vật động khi zoom và nút mở rộng (`M`).
  - Xây dựng **Hải Đồ tương tác kiểu Google Maps** (`WorldMapModal.jsx` + logic thuần `mapViewport.js`): kéo thả mượt, zoom theo con trỏ chuột & chụm 2 ngón trên điện thoại, hiển thị động theo mức zoom (LOD), tìm kiếm/lọc Công trình · NPC · Kho báu, nhảy nhanh 5 đảo, thanh tỉ lệ mét động, thẻ địa điểm & ghim dẫn đường.
  - Thiết kế **Sổ Hành Trình dạng cuốn sách bìa sơn mài mở 2 trang** (`JournalModal.jsx`) với 3 thẻ ruy-băng (`Hành Trình`, `Ấn & Huy Hiệu`, `Tủ Sổ Sách`), kèm widget cuốn sách mini ở góc trên phải mở nhanh bằng phím **`Tab`**.
  - Xây dựng **Trang Cài Đặt trò chơi** (`SettingsModal.jsx`) gồm 4 mục (Âm thanh, Đồ họa, Điều khiển PC & Mobile, Hệ thống/Trực tuyến), mở bằng phím **`Esc`** hoặc nút bánh răng góc trên phải.
  - Xây dựng **Trung tâm Điều khiển HUD** (`ControlCenterHud.jsx` + `control-center.css`): thanh điều khiển gọn ở đáy giữa trên PC và cụm thao tác 2 ngón tay (Joystick trái + nút Nhảy/Chạy nhanh/Biểu cảm phải) trên điện thoại.
- **File chính:** `frontend/src/game/GameRoute.jsx`, `frontend/src/game/ui/ControlCenterHud.jsx`, `frontend/src/game/ui/MinimapHud.jsx`, `frontend/src/game/ui/WorldMapModal.jsx`, `frontend/src/game/ui/mapViewport.js`, `frontend/src/game/ui/JournalModal.jsx`, `frontend/src/game/ui/SettingsModal.jsx`, `frontend/src/game/ui/control-center.css`, `frontend/tests/hud-map-viewport.test.mjs`.
- **Kiểm thử & số đo:**
  - `node --test "frontend/tests/*.test.mjs"`: **291/291 PASS** (gồm 4 test mới cho `mapViewport.js`).
  - `npm --prefix frontend run build` & `build:competition`: **PASS (0 lỗi)**.
  - Playtest trực quan `game_use` trên PC `1280×720` (`tp=lang`: **69/90 draw calls**) và Mobile `390×844` (`tp=lang`: **58/90 draw calls**): kiểm đủ Hải Đồ phóng to, Sổ Hành Trình (`Tab`), Cài đặt (`Esc`), không tràn ngang.
