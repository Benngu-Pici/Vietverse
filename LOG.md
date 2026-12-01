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
