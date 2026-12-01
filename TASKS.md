# TASKS — Lộ Trình Thực Thi Quần Đảo Bến Vạn Sắc (V2)

> **Quy tắc:** Mỗi task làm xong trọn vẹn trong **1 lần chạy**, không làm gãy `/game3d`, pass `npm --prefix frontend run build` (0 lỗi) và giữ **ngân sách cứng `< 90 draw calls`** kiểm tra bằng `?debug`.  
> **Định dạng cho script:** Mỗi task bắt đầu bằng `- [ ] Txx — ...` (chuyển thành `- [x]` sau khi xong và đã ghi `LOG.md`).

---

## Pha 1 · Đo Lường `?debug`, NPC Registry & 12 Ô Neo

- [x] T01 — Thêm chế độ `?debug` (FPS, draw calls, triangles, tọa độ) và dịch chuyển nhanh `?debug&tp=<ten-vung>`
  - **Phạm vi:** Tạo `frontend/src/game/ui/DebugOverlay.jsx`, nối vào `GameRoute.jsx` và `Voyage.jsx`.
  - **Chi tiết:** Đọc query `?debug` và `?debug&tp=...` (`lang`, `doi-truc`, `hai-dang`, `cho-noi`, `dao-suong-mu`; ở V1 tạm ánh xạ vào 5 tọa độ sẵn có trên bản đồ rồi tự động trỏ đúng 5 đảo ở T05). Hiển thị FPS, `gl.info.render.calls`, `triangles`, vị trí `(x,y,z)`, cảnh báo đỏ nếu `calls >= 90`, và 5 nút bấm dịch chuyển nhanh.
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; mở `/game3d?debug` thấy bảng FPS + draw calls (`< 90`) + 5 nút dịch chuyển; mở `/game3d?debug&tp=hai-dang` nhân vật xuất hiện đúng tọa độ đích; mở `/game3d` thường không hiện bảng debug.

- [x] T02 — Tạo `npcAnchors.js` (12 ô neo NPC) và `npcRegistry.js` (chuẩn dữ liệu JSON + đọc RTDB `harborNpcs/`)
  - **Phạm vi:** Tạo `frontend/src/game/content/npcAnchors.js` và `frontend/src/game/content/npcRegistry.js`.
  - **Chi tiết:** Định nghĩa đủ 12 ô neo (`village_plaza`, `village_press`, `village_pier`, `hill_gate`, `hill_bamboo`, `hill_lookout`, `east_cove`, `east_lighthouse`, `south_market`, `south_flowerboat`, `south_fishing`, `mist_shrine`) với tọa độ V1 an toàn (kèm tọa độ V2 dự phòng cho T05). Chuẩn hóa schema NPC (`id`, `name`, `role`, `provinceName`, `anchorId`, `appearance`, `dialogue`, `challengeType`, `challengeData`, `reward`) và chuyển 3 NPC gốc (`An Nhiên`, `Hải An`, `Minh Khang`) sang dùng registry, hỗ trợ gộp thêm NPC từ Firebase RTDB `harborNpcs/` (fallback sạch nếu rỗng/offline).
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; kiểm tra bằng node script hoặc console thấy 12 ô neo hợp lệ và registry trả về đủ 3 NPC mặc định kèm đầy đủ thuộc tính chuẩn hóa.

- [x] T03 — Xây `NpcManager.jsx` thay danh sách NPC cứng và giữ nguyên toàn bộ hội thoại / thử thách GĐ4
  - **Phạm vi:** Tạo `frontend/src/game/actors/NpcManager.jsx`, cập nhật `StoryKeepers.jsx`, `Voyage.jsx`, `GameRoute.jsx`, `ChallengeModal.jsx`.
  - **Chi tiết:** `NpcManager.jsx` sinh toàn bộ NPC từ `npcRegistry.js` theo đúng `anchorId`, hỗ trợ đổi ngoại hình/đạo cụ (`book`, `scroll`, `postcards`, `lantern`) và hỗ trợ cả NPC tùy chỉnh chỉ có `dialogue` + `quiz` hoặc `treasure_clue`. Không xóa file cũ; giữ nguyên tương tác phím `E` và nhấp chuột vào NPC.
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; mở `/game3d?debug` thấy đủ 3 NPC đứng đúng vị trí, vẫy chào khi tới gần, bấm `E` mở được thử thách như GĐ4, và `draw calls < 90`.

---

## Pha 2 · Địa Hình Thế Giới Mở V2 (`140m × 140m`), Cầu Vòm Cao & Minimap

- [x] T04 — Xây bộ máy địa hình đảo 5 vùng `terrain.js` (heightfield giải tích + đường dốc đồi + mặt nước liên thông)
  - **Phạm vi:** Tạo `frontend/src/game/world/terrain.js` (giữ `ground.js` làm cầu nối/export tương thích ngược để không gãy module nào).
  - **Chi tiết:** Xây hàm `terrainHeight(x, z)` cho bản đồ `140m × 140m` gồm 5 vùng: `lang` (trung tâm), `doi-truc` (3 tầng bậc thang cao tới `4.5m`), `hai-dang` (đảo đá phía đông), `cho-noi` (cụm cù lao phía nam), `dao-suong-mu` (đảo phía tây bị chặn bởi rào sương khi chưa mở khóa). Định nghĩa `walkable(x, z)`, `canRow(x, z)` (cho phép chèo **xuyên gầm Cầu Vòm Cao** đi khắp 5 vùng), `landingFor(x, z)`, `regionAt(x, z)` và cập nhật 12 tọa độ `npcAnchors.js` khớp địa hình V2.
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; chạy script node kiểm tra `walkable` tại cả 12 ô neo đều `true`, `canRow` đi thông từ phía đông qua gầm cầu sang phía tây và phía nam, độ cao `doi-truc` đạt 3 tầng (`> 4m`).

- [x] T05 — Dựng lưới địa hình 5 vùng đảo, Quảng Trường Trống Đồng & Cầu Vòm Gỗ Cao (`Archipelago.jsx` + nâng cấp `Water.jsx`)
  - **Phạm vi:** Tạo `frontend/src/game/world/Archipelago.jsx`, cập nhật `Water.jsx`, `Harbor.jsx`, `Voyage.jsx`.
  - **Chi tiết:** Sinh lưới địa hình 5 đảo tô màu đỉnh theo độ cao/độ dốc (đáy ngọc → cát ướt → cát vàng → cỏ → đá bậc thang); dựng **Quảng Trường Trống Đồng Vietverse** (mặt trống đồng lớn + 7 hốc Mảnh Ấn) ở `lang`; thay cầu phẳng bằng **Cầu Vòm Gỗ Cao** đủ khoảng không cho thuyền chui qua; mở rộng `Water.jsx` (`220m × 220m`) dùng độ sâu từ `terrainHeight` để có bọt ven bờ bao quanh cả 5 đảo. Cập nhật `?debug&tp=` nhảy chính xác tới 5 vùng mới.
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; test qua `?debug&tp=lang`, `doi-truc`, `hai-dang`, `cho-noi`, `dao-suong-mu` thấy đủ 5 vùng địa hình không bị lơ lửng; chèo thuyền chui gọn qua gầm Cầu Vòm sang bờ tây; `draw calls < 90` ở mọi vùng.

- [ ] T06 — Trang trí kiến trúc đặc trưng 5 sinh cảnh bằng Instancing/Batching (Cổ Thành, Tháp Hải Đăng, Chợ Nổi, Miếu Cổ)
  - **Phạm vi:** Mở rộng `frontend/src/game/world/Archipelago.jsx` và `LivingWorld.jsx`.
  - **Chi tiết:** Dựng bằng geometry gộp (`mergeGeometries`) + `InstancedMesh` để giữ draw call cực thấp: rừng trúc đung đưa + cổng Cổ Thành + Đài Vọng Cảnh (`doi-truc`); Tháp Hải Đăng Đông + xác thuyền cổ + san hô dưới nước (`hai-dang`); cầu sàn gỗ + ghe hàng chợ nổi + rừng tràm (`cho-noi`); màn Sương Lãng Quên + cổng Miếu Cổ (`dao-suong-mu`).
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; mở `/game3d?debug` đi qua 5 vùng thấy rõ cột mốc nhận diện ở đường chân trời (Cổ Thành, Hải Đăng, Chợ Nổi, Đảo Sương Mù) và `draw calls < 90`.

- [ ] T07 — Thêm Minimap mực tàu & La bàn khám phá (`MinimapHud.jsx`)
  - **Phạm vi:** Tạo `frontend/src/game/ui/MinimapHud.jsx`, cập nhật `GameRoute.jsx`, `Voyage.jsx`, `game.css`.
  - **Chi tiết:** Vẽ minimap bằng Canvas 2D nhẹ mang phong cách bản đồ giấy dó mực tàu: hiển thị đường viền 5 đảo, vị trí nhân vật + hướng nhìn, vị trí thuyền nan, các trạm NPC, vùng Sương Lãng Quên chưa mở khóa và cho phép bấm thu gọn/mở rộng (tối ưu mobile).
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; thấy minimap góc màn hình cập nhật mượt khi đi bộ/chèo thuyền, ẩn/hiện được không che nút cảm ứng, `draw calls` WebGL không tăng.

---

## Pha 3 · Truy Tìm Kho Báu 3D, Radar Rồng Hồng & Đố Môi Trường

- [ ] T08 — Tạo dữ liệu 15 Kho Báu 3D (`treasures.js`), hiển thị gò cát/rương và thao tác đào/mở bằng phím `F` (`Treasures.jsx`)
  - **Phạm vi:** Tạo `frontend/src/game/content/treasures.js`, `frontend/src/game/world/Treasures.jsx`, cập nhật `controls/input.jsx`, `useHarborProgress.js`, `Voyage.jsx`, `GameRoute.jsx`.
  - **Chi tiết:** Bố trí 15 kho báu trên 5 vùng (gò cát lấp lánh đào bằng `F`, rương khóa cổ ngữ chỉ lộ ổ khóa ban đêm dưới Đèn Lồng, 2 Đại Rương Di Sản). Thêm hoạt ảnh nhân vật cúi đào + tung đất/kim tuyến + rương bật nắp + cộng Xu/EXP và lưu tiến độ `treasuresFound` vào localStorage + RTDB.
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; tới gần gò cát ở `lang` thấy nút `Đào [F]`, nhấn `F` rương bật lên kèm thưởng Xu & tiến độ tăng `1/15`; reload trang vẫn giữ rương đã mở; `draw calls < 90`.

- [ ] T09 — Tích hợp Radar Cảm Ứng Rồng Hồng (*Hot/Cold AI*) & Bản Đồ Kho Báu Xé Mảnh (`TreasureMapModal.jsx`)
  - **Phạm vi:** Cập nhật `Voyage.jsx`, `useHarborSound.js`, tạo `frontend/src/game/ui/TreasureMapModal.jsx`.
  - **Chi tiết:** Khi nhân vật vào bán kính `12m` quanh kho báu chưa mở, Rồng Hồng tự bay lệch hướng về phía kho báu, phát tiếng báo nhịp (`play('radar')`) nhanh dần khi càng gần và tỏa vòng sáng hồng ấm. Thêm 3 **Mảnh Bản Đồ Cổ** (nhặt từ xác thuyền/rương/chai thư) ghép thành bản đồ vẽ tay mực tàu chỉ vị trí 2 Đại Rương Di Sản (`Mảnh Ấn 2` & `Mảnh Ấn 6`).
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; đứng cách kho báu chưa mở `< 12m` thấy Rồng Hồng đổi hướng bay về phía rương & phát tín hiệu; mở Bản Đồ Kho Báu thấy mảnh đã nhặt hiển thị trực quan.

- [ ] T10 — Xây 4 câu đố môi trường 3D: Trống Đồng Cộng Hưởng, 3 Trụ Đèn Đá Bắc, Thắp Hải Đăng Đông & Đom Đóm Dẫn Đường
  - **Phạm vi:** Tạo `frontend/src/game/world/Puzzles.jsx`, cập nhật `Voyage.jsx`, `useHarborProgress.js`, `GameRoute.jsx`.
  - **Chi tiết:**
    - `lang`: Gõ Trống Đồng theo nhịp gợi ý → nhận **Mảnh Ấn 1 (`the1.png`)**.
    - `doi-truc`: Đưa Đèn Lồng thắp 3 trụ đá đúng thứ tự `1010 → 1054 → 2010` → mở rương **Mảnh Ấn 3 (`the3.png`)**.
    - `hai-dang`: Nhặt 2 vật phẩm (Thấu kính + Dầu tràm) mang lên Tháp Hải Đăng bật chùm sáng xoay ngang vịnh → lưu trạng thái `lighthouseLit = true`.
    - `cho-noi`: Chạm Đom Đóm Dẫn Đường ban đêm và đuổi theo tới đích để mở rương kho báu ẩn.
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; dùng `?debug&tp=` test từng câu đố hoàn thành được trọn vẹn, lưu bền vững sau reload, chùm sáng Hải Đăng Đông hiện rõ sau khi thắp, `draw calls < 90`.

---

## Pha 4 · Câu Cá, Đua Thuyền Hoa Đăng & Sạp Phụ Kiện Nhân Vật / Rồng Hồng

- [ ] T11 — Xây cơ chế Câu Cá & Vớt Chai Thư 3D (8 loài cá Việt + Chai Thư manh mối)
  - **Phạm vi:** Tạo `frontend/src/game/content/fishing.js`, `frontend/src/game/ui/FishingBar.jsx`, cập nhật `Voyage.jsx`, `GameRoute.jsx`, `useHarborProgress.js`.
  - **Chi tiết:** Tại cầu gỗ, chòi câu `cho-noi` hoặc khi ngồi trên thuyền, nhấn `F` thả phao câu xuống mặt nước; xuất hiện thanh canh nhịp 1 nút bấm mượt mà. Kéo trúng nhận 1 trong **8 loài cá Việt**, **Đồ Gốm Cổ** (+Xu) hoặc **Chai Thư Ký Ức** (chứa mảnh bản đồ & mẩu chuyện lịch sử gắn Explore), lưu vào sổ cá.
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; đứng trên cầu/thuyền nhấn `F` hiện phao & thanh canh nhịp, bắt được cá/chai thư, cộng Xu và lưu số loài cá đã bắt (`X/8`).

- [ ] T12 — Xây Đường Đua Thuyền Hoa Đăng 45 giây tại Chợ Nổi Nam
  - **Phạm vi:** Tạo `frontend/src/game/world/BoatRace.jsx`, cập nhật `Voyage.jsx`, `GameRoute.jsx`, `useHarborProgress.js`.
  - **Chi tiết:** Đặt Cổng Xuất Phát đua thuyền ở `cho-noi` + 10 Cổng Hoa Đăng nổi trên mặt nước (kèm dải nước tăng tốc). Khi ngồi thuyền đi qua/bấm bắt đầu, đồng hồ đếm ngược 45s chạy; vượt đủ 10 cổng lưu kỷ lục thời gian tốt nhất (`bestRaceSec`), thưởng Xu và trao **Mảnh Ấn 5 (`the5.png`)** lần đầu.
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; dùng `?debug&tp=cho-noi`, lên thuyền bắt đầu đua, đi qua cổng nghe tiếng chuông & đếm `1/10 → 10/10`, kết thúc hiện thành tích và lưu kỷ lục; `draw calls < 90`.

- [ ] T13 — Xây Sạp Phụ Kiện Bến Vạn Sắc (`ShopModal.jsx`) mua đồ cho Nhân vật & Phụ kiện 3D cho Rồng Hồng
  - **Phạm vi:** Tạo `frontend/src/game/content/shopItems.js`, `frontend/src/game/ui/ShopModal.jsx`, cập nhật `GlbTravelers.jsx`, `Travelers.jsx`, `useHarborProgress.js`, `GameRoute.jsx`.
  - **Chi tiết:** Dựng sạp bán hàng tương tác ở `lang`; người chơi dùng Xu mua: áo/nón/đèn lồng mới, **phụ kiện gắn trực tiếp lên Rồng Hồng 3D** (nón lá mini trên sừng, khăn đỏ son thêu chỉ vàng, vòng ngọc cổ), nâng cấp tốc độ chèo thuyền & tầm Radar Rồng (`12m → 18m`). Đồng bộ trang bị vào RTDB `players/{uid}`.
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; mở Sạp, mua và trang bị Nón Lá Mini cho Rồng Hồng thấy nón hiển thị ngay trên đầu Rồng trong cảnh 3D và giữ nguyên sau reload; `draw calls < 90`.

---

## Pha 5 · 7 Mảnh Ấn, Mở Khóa Đảo Sương Mù, Hộ Chiếu Thương Hiệu & Lễ Hội Hồi 4

- [ ] T14 — Liên kết đủ 7 Mảnh Ấn (`the1`–`the7`) vào Quảng Trường Trống Đồng & cơ chế mở khóa Đảo Sương Mù
  - **Phạm vi:** Cập nhật `content/chapters.js`, `progress/useHarborProgress.js`, `Archipelago.jsx`, `StampRitualModal.jsx`, `AtlasDeckModal.jsx`.
  - **Chi tiết:** Hiển thị 7 hốc Mảnh Ấn phát sáng dần trên Quảng Trường Trống Đồng tương ứng đúng bảng ánh xạ `the1–the7`. Thực thi đúng điều kiện đã chốt: **khi `lighthouseLit === true` VÀ đã đặt đủ `>= 4` Mảnh Ấn**, màn Sương Lãng Quên phía tây dạt ra, mở lối cập bến vào `dao-suong-mu` và kích hoạt Miếu Cổ lấy **Mảnh Ấn 7 (`the7.png`)**.
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; trước khi đủ điều kiện, Đảo Sương Mù phủ sương và báo rõ tiến độ (*Hải Đăng Đông + X/4 Mảnh Ấn*); khi đủ điều kiện (test bằng chơi thật hoặc cờ `?debug`), sương tan và mở được Miếu Cổ lấy Mảnh Ấn 7.

- [ ] T15 — Hoàn thiện Hộ Chiếu Nhà Thám Hiểm Vietverse (`1080×1350` PNG), Lễ Hội Khai Ấn Hồi 4 & kiểm thử toàn diện
  - **Phạm vi:** Tạo `frontend/src/game/ui/PassportModal.jsx`, cập nhật `Archipelago.jsx`, `LivingWorld.jsx`, `GameRoute.jsx`, `scripts/playtest-harbor.mjs`.
  - **Chi tiết:** Khi đặt Mảnh Ấn 7 tại Quảng Trường Trống Đồng / Xưởng In → kích hoạt **Lễ Hội Hoa Đăng Toàn Quần Đảo** (đèn trời, hoa đăng, pháo hoa giấy dó, nhạc ngũ cung chúc mừng). Thêm **Hộ Chiếu Nhà Thám Hiểm Vietverse** tải ảnh PNG `1080×1350` tổng hợp tên người chơi, `X/15` kho báu, `X/7` lá bài, `X/8` loài cá, kỷ lục đua thuyền, triện đỏ son & wordmark **VIETVERSE**, kèm nút đi thẳng `/explore`, `/ar`, `/profile`. Cập nhật script kiểm thử regression và đo FPS + draw calls cả 5 vùng.
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; tải được file PNG Hộ Chiếu sắc nét; Lễ Hội Hồi 4 kích hoạt mượt; đo trên `/game3d?debug` cả 5 vùng đều `< 90 draw calls`; không lỗi console WebGL/Audio khi ra/vào `/game3d` nhiều lần.

---

## Pha 6 · Âm Thanh V2 & Bộ Thẻ Bài 120 Lá

- [ ] T16 — Âm thanh: mở rộng hệ thống âm thanh hiện có (`useHarborSound`/`soundscape`) cho V2: tiếng môi trường theo vùng, tiếng sự kiện đã gọi `play(...)` (radar, đào, mở rương, câu cá, hoàn thành câu đố, nhận Mảnh Ấn), nút bật/tắt và chỉnh âm lượng, nhớ lựa chọn. Không phát tiếng trước khi người chơi tương tác lần đầu. Build 0 lỗi.

- [~] T17 — Thẻ bài 40 lá chủ chốt (CHỜ: mình xuất ảnh PNG từ Canva vào `assets-src/cards/` và đưa `cards.csv`): chuyển PNG sang WebP hai cỡ (thumb ~400px, đầy đủ ~900px) vào `frontend/public/assets/cards/`; hoàn thiện `content/cardCatalog.js` đủ 40 lá chủ chốt từ `cards.csv`; thay toàn bộ ảnh bài cũ ở `HomePage`, `ExplorePage`, 3 NPC cũ, thẻ PNG chia sẻ và liên kết `/ar`; 7 lá "Bản Sắc" của Mảnh Ấn cấu hình bằng dữ liệu (cờ `seal` 1–7), không viết cứng. Tải ảnh lazy, dung lượng trang chủ không tăng quá 20%.

---

## Pha 7 · Trực Tuyến (Online), Bạn Bè, Lập Đội & Minigame Nhiều Người

- [ ] T18 — Thiết kế online (CHỈ VIẾT TÀI LIỆU `docs/ONLINE_DESIGN.md`, không viết code): so sánh Firebase RTDB/Firestore với một server thời gian thực riêng (Colyseus hoặc Socket.io) cho: vị trí người chơi trong thế giới 3D, chat, bạn bè, đội, minigame. Nêu chi phí ước tính, số người tối đa mỗi phòng, rủi ro, đề xuất chọn cái nào và lý do, kế hoạch triển khai từng bước. Mình sẽ duyệt và chốt trước khi làm T19.

- [~] T19 — Hồ sơ & trạng thái online (CHỜ: mình chốt T18): hồ sơ người chơi công khai (tên hiển thị, avatar, mã bạn bè), trạng thái online/offline/đang chơi, tách riêng dữ liệu công khai và riêng tư.

- [~] T20 — Kết bạn (CHỜ T19): tìm theo tên hoặc mã bạn, gửi/nhận/chấp nhận/từ chối lời mời, danh sách bạn kèm trạng thái, chặn người dùng, UI trong game và trên `/profile`.

- [~] T21 — Nhắn tin & chat (CHỜ T20): nhắn riêng 1-1, kênh chat chung theo vùng đảo, giới hạn tốc độ gửi, lọc từ cấm cơ bản, báo cáo tin nhắn, chặn.

- [~] T22 — Nhiều người trong thế giới 3D (CHỜ T19 và hoàn tất T04-T07): thấy người chơi khác di chuyển (gửi vị trí ~10 lần/giây, nội suy mượt), nhãn tên, bong bóng chat; tối đa 12 người hiển thị mỗi phòng; avatar người khác dùng instancing hoặc mô hình nhẹ, không làm vượt ngân sách draw call; phòng/kênh theo phiên.

- [~] T23 — Lập đội (CHỜ T21): tạo/mời/rời đội, đội trưởng, chat đội, hiển thị đồng đội trên minimap.

- [~] T24 — Thử thách đội (CHỜ T23 và T09-T10): ít nhất 2 thử thách hợp tác trong thế giới (ví dụ thắp 3 Trụ Đèn Đá cùng lúc bởi 3 người; rương cần 2 người mở), thưởng Xu/EXP chia cho cả đội.

- [~] T25 — Khung minigame (CHỜ T23): sảnh chờ, vào phòng, bắt đầu cùng lúc, kết quả, bảng xếp hạng; kèm 1 minigame mẫu hoàn chỉnh (đố vui thời gian thực về các lá bài).

- [~] T26 — Thêm 2 minigame (CHỜ T25): ví dụ đua Thuyền Hoa Đăng nhiều người và ghép thẻ bài đối kháng, dùng chung khung minigame.

- [~] T27 — Hoàn thiện & an toàn online (CHỜ T21-T26): Firebase security rules cho từng collection (viết thành file, KHÔNG tự deploy), giới hạn tốc độ, nút báo cáo/chặn, kiểm thử bằng 3 tài khoản thử, kiểm tra hiệu năng khi 12 người cùng phòng.
