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

- [x] T06 — Trang trí kiến trúc đặc trưng 5 sinh cảnh bằng Instancing/Batching (Cổ Thành, Tháp Hải Đăng, Chợ Nổi, Miếu Cổ)
  - **Phạm vi:** Mở rộng `frontend/src/game/world/Archipelago.jsx` và `LivingWorld.jsx`.
  - **Chi tiết:** Dựng bằng geometry gộp (`mergeGeometries`) + `InstancedMesh` để giữ draw call cực thấp: rừng trúc đung đưa + cổng Cổ Thành + Đài Vọng Cảnh (`doi-truc`); Tháp Hải Đăng Đông + xác thuyền cổ + san hô dưới nước (`hai-dang`); cầu sàn gỗ + ghe hàng chợ nổi + rừng tràm (`cho-noi`); màn Sương Lãng Quên + cổng Miếu Cổ (`dao-suong-mu`).
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; mở `/game3d?debug` đi qua 5 vùng thấy rõ cột mốc nhận diện ở đường chân trời (Cổ Thành, Hải Đăng, Chợ Nổi, Đảo Sương Mù) và `draw calls < 90`.

- [x] T07 — Thêm Minimap mực tàu & La bàn khám phá (`MinimapHud.jsx`)
  - **Phạm vi:** Tạo `frontend/src/game/ui/MinimapHud.jsx`, cập nhật `GameRoute.jsx`, `Voyage.jsx`, `game.css`.
  - **Chi tiết:** Vẽ minimap bằng Canvas 2D nhẹ mang phong cách bản đồ giấy dó mực tàu: hiển thị đường viền 5 đảo, vị trí nhân vật + hướng nhìn, vị trí thuyền nan, các trạm NPC, vùng Sương Lãng Quên chưa mở khóa và cho phép bấm thu gọn/mở rộng (tối ưu mobile).
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; thấy minimap góc màn hình cập nhật mượt khi đi bộ/chèo thuyền, ẩn/hiện được không che nút cảm ứng, `draw calls` WebGL không tăng.

---

## Pha 3 · Truy Tìm Kho Báu 3D, Radar Rồng Hồng & Đố Môi Trường

- [x] T08 — Tạo dữ liệu 15 Kho Báu 3D (`treasures.js`), hiển thị gò cát/rương và thao tác đào/mở bằng phím `F` (`Treasures.jsx`)
  - **Phạm vi:** Tạo `frontend/src/game/content/treasures.js`, `frontend/src/game/world/Treasures.jsx`, cập nhật `controls/input.jsx`, `useHarborProgress.js`, `Voyage.jsx`, `GameRoute.jsx`.
  - **Chi tiết:** Bố trí 15 kho báu trên 5 vùng (gò cát lấp lánh đào bằng `F`, rương khóa cổ ngữ chỉ lộ ổ khóa ban đêm dưới Đèn Lồng, 2 Đại Rương Di Sản). Thêm hoạt ảnh nhân vật cúi đào + tung đất/kim tuyến + rương bật nắp + cộng Xu/EXP và lưu tiến độ `treasuresFound` vào localStorage + RTDB.
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; tới gần gò cát ở `lang` thấy nút `Đào [F]`, nhấn `F` rương bật lên kèm thưởng Xu & tiến độ tăng `1/15`; reload trang vẫn giữ rương đã mở; `draw calls < 90`.

- [x] T09 — Tích hợp Radar Cảm Ứng Rồng Hồng (*Hot/Cold AI*) & Bản Đồ Kho Báu Xé Mảnh (`TreasureMapModal.jsx`)
  - **Phạm vi:** Cập nhật `Voyage.jsx`, `useHarborSound.js`, tạo `frontend/src/game/ui/TreasureMapModal.jsx`.
  - **Chi tiết:** Khi nhân vật vào bán kính `12m` quanh kho báu chưa mở, Rồng Hồng tự bay lệch hướng về phía kho báu, phát tiếng báo nhịp (`play('radar')`) nhanh dần khi càng gần và tỏa vòng sáng hồng ấm. Thêm 3 **Mảnh Bản Đồ Cổ** (nhặt từ xác thuyền/rương/chai thư) ghép thành bản đồ vẽ tay mực tàu chỉ vị trí 2 Đại Rương Di Sản (`Mảnh Ấn 2` & `Mảnh Ấn 6`).
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; đứng cách kho báu chưa mở `< 12m` thấy Rồng Hồng đổi hướng bay về phía rương & phát tín hiệu; mở Bản Đồ Kho Báu thấy mảnh đã nhặt hiển thị trực quan.

- [x] T10 — Xây 4 câu đố môi trường 3D: Trống Đồng Cộng Hưởng, 3 Trụ Đèn Đá Bắc, Thắp Hải Đăng Đông & Đom Đóm Dẫn Đường
  - **Phạm vi:** Tạo `frontend/src/game/world/Puzzles.jsx`, cập nhật `Voyage.jsx`, `useHarborProgress.js`, `GameRoute.jsx`.
  - **Chi tiết:**
    - `lang`: Gõ Trống Đồng theo nhịp gợi ý → nhận **Mảnh Ấn 1 (`the1.png`)**.
    - `doi-truc`: Đưa Đèn Lồng thắp 3 trụ đá đúng thứ tự `1010 → 1054 → 2010` → mở rương **Mảnh Ấn 3 (`the3.png`)**.
    - `hai-dang`: Nhặt 2 vật phẩm (Thấu kính + Dầu tràm) mang lên Tháp Hải Đăng bật chùm sáng xoay ngang vịnh → lưu trạng thái `lighthouseLit = true`.
    - `cho-noi`: Chạm Đom Đóm Dẫn Đường ban đêm và đuổi theo tới đích để mở rương kho báu ẩn.
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; dùng `?debug&tp=` test từng câu đố hoàn thành được trọn vẹn, lưu bền vững sau reload, chùm sáng Hải Đăng Đông hiện rõ sau khi thắp, `draw calls < 90`.

---

## Pha 4 · Câu Cá, Đua Thuyền Hoa Đăng & Sạp Phụ Kiện Nhân Vật / Rồng Hồng

- [x] T11 — Xây cơ chế Câu Cá & Vớt Chai Thư 3D (8 loài cá Việt + Chai Thư manh mối)
  - **Phạm vi:** Tạo `frontend/src/game/content/fishing.js`, `frontend/src/game/ui/FishingBar.jsx`, cập nhật `Voyage.jsx`, `GameRoute.jsx`, `useHarborProgress.js`.
  - **Chi tiết:** Tại cầu gỗ, chòi câu `cho-noi` hoặc khi ngồi trên thuyền, nhấn `F` thả phao câu xuống mặt nước; xuất hiện thanh canh nhịp 1 nút bấm mượt mà. Kéo trúng nhận 1 trong **8 loài cá Việt**, **Đồ Gốm Cổ** (+Xu) hoặc **Chai Thư Ký Ức** (chứa mảnh bản đồ & mẩu chuyện lịch sử gắn Explore), lưu vào sổ cá.
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; đứng trên cầu/thuyền nhấn `F` hiện phao & thanh canh nhịp, bắt được cá/chai thư, cộng Xu và lưu số loài cá đã bắt (`X/8`).

- [x] T12 — Xây Đường Đua Thuyền Hoa Đăng 45 giây tại Chợ Nổi Nam
  - **Phạm vi:** Tạo `frontend/src/game/world/BoatRace.jsx`, cập nhật `Voyage.jsx`, `GameRoute.jsx`, `useHarborProgress.js`.
  - **Chi tiết:** Đặt Cổng Xuất Phát đua thuyền ở `cho-noi` + 10 Cổng Hoa Đăng nổi trên mặt nước (kèm dải nước tăng tốc). Khi ngồi thuyền đi qua/bấm bắt đầu, đồng hồ đếm ngược 45s chạy; vượt đủ 10 cổng lưu kỷ lục thời gian tốt nhất (`bestRaceSec`), thưởng Xu và trao **Mảnh Ấn 5 (`the5.png`)** lần đầu.
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; dùng `?debug&tp=cho-noi`, lên thuyền bắt đầu đua, đi qua cổng nghe tiếng chuông & đếm `1/10 → 10/10`, kết thúc hiện thành tích và lưu kỷ lục; `draw calls < 90`.

- [x] T13 — Xây Sạp Phụ Kiện Bến Vạn Sắc (`ShopModal.jsx`) mua đồ cho Nhân vật & Phụ kiện 3D cho Rồng Hồng
  - **Phạm vi:** Tạo `frontend/src/game/content/shopItems.js`, `frontend/src/game/ui/ShopModal.jsx`, cập nhật `GlbTravelers.jsx`, `Travelers.jsx`, `useHarborProgress.js`, `GameRoute.jsx`.
  - **Chi tiết:** Dựng sạp bán hàng tương tác ở `lang`; người chơi dùng Xu mua: áo/nón/đèn lồng mới, **phụ kiện gắn trực tiếp lên Rồng Hồng 3D** (nón lá mini trên sừng, khăn đỏ son thêu chỉ vàng, vòng ngọc cổ), nâng cấp tốc độ chèo thuyền & tầm Radar Rồng (`12m → 18m`). Đồng bộ trang bị vào RTDB `players/{uid}`.
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; mở Sạp, mua và trang bị Nón Lá Mini cho Rồng Hồng thấy nón hiển thị ngay trên đầu Rồng trong cảnh 3D và giữ nguyên sau reload; `draw calls < 90`.

---

## Pha 5 · 7 Mảnh Ấn, Mở Khóa Đảo Sương Mù, Hộ Chiếu Thương Hiệu & Lễ Hội Hồi 4

- [x] T14 — Liên kết đủ 7 Mảnh Ấn (`the1`–`the7`) vào Quảng Trường Trống Đồng & cơ chế mở khóa Đảo Sương Mù
  - **Phạm vi:** Cập nhật `content/chapters.js`, `progress/useHarborProgress.js`, `Archipelago.jsx`, `StampRitualModal.jsx`, `AtlasDeckModal.jsx`.
  - **Chi tiết:** Hiển thị 7 hốc Mảnh Ấn phát sáng dần trên Quảng Trường Trống Đồng tương ứng đúng bảng ánh xạ `the1–the7`. Thực thi đúng điều kiện đã chốt: **khi `lighthouseLit === true` VÀ đã đặt đủ `>= 4` Mảnh Ấn**, màn Sương Lãng Quên phía tây dạt ra, mở lối cập bến vào `dao-suong-mu` và kích hoạt Miếu Cổ lấy **Mảnh Ấn 7 (`the7.png`)**.
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; trước khi đủ điều kiện, Đảo Sương Mù phủ sương và báo rõ tiến độ (*Hải Đăng Đông + X/4 Mảnh Ấn*); khi đủ điều kiện (test bằng chơi thật hoặc cờ `?debug`), sương tan và mở được Miếu Cổ lấy Mảnh Ấn 7.

- [x] T15 — Hoàn thiện Hộ Chiếu Nhà Thám Hiểm Vietverse (`1080×1350` PNG), Lễ Hội Khai Ấn Hồi 4 & kiểm thử toàn diện
  - **Phạm vi:** Tạo `frontend/src/game/ui/PassportModal.jsx`, cập nhật `Archipelago.jsx`, `LivingWorld.jsx`, `GameRoute.jsx`, `scripts/playtest-harbor.mjs`.
  - **Chi tiết:** Khi đặt Mảnh Ấn 7 tại Quảng Trường Trống Đồng / Xưởng In → kích hoạt **Lễ Hội Hoa Đăng Toàn Quần Đảo** (đèn trời, hoa đăng, pháo hoa giấy dó, nhạc ngũ cung chúc mừng). Thêm **Hộ Chiếu Nhà Thám Hiểm Vietverse** tải ảnh PNG `1080×1350` tổng hợp tên người chơi, `X/15` kho báu, `X/7` lá bài, `X/8` loài cá, kỷ lục đua thuyền, triện đỏ son & wordmark **VIETVERSE**, kèm nút đi thẳng `/explore`, `/ar`, `/profile`. Cập nhật script kiểm thử regression và đo FPS + draw calls cả 5 vùng.
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` pass 0 lỗi; tải được file PNG Hộ Chiếu sắc nét; Lễ Hội Hồi 4 kích hoạt mượt; đo trên `/game3d?debug` cả 5 vùng đều `< 90 draw calls`; không lỗi console WebGL/Audio khi ra/vào `/game3d` nhiều lần.

---

## Pha 6 · Âm Thanh V2 & Bộ Thẻ Bài 120 Lá

- [x] T16 — Âm thanh: mở rộng hệ thống âm thanh hiện có (`useHarborSound`/`soundscape`) cho V2: tiếng môi trường theo vùng, tiếng sự kiện đã gọi `play(...)` (radar, đào, mở rương, câu cá, hoàn thành câu đố, nhận Mảnh Ấn), nút bật/tắt và chỉnh âm lượng, nhớ lựa chọn. Không phát tiếng trước khi người chơi tương tác lần đầu. Build 0 lỗi.

- [x] T17 — Thẻ bài phần 1 · ảnh & dữ liệu: chuyển ảnh PNG gốc trong `assets-src/cards/Cards/Final` sang WebP hai cỡ (thumb ~400px, đầy đủ ~900px) vào `frontend/public/assets/cards/`; mở rộng `cards.csv` thành 58 lá (40 thường + 16 phép + 2 đặc biệt) kèm mô tả; sinh `content/deckCards.js` và nối vào `content/cardCatalog.js` mà không đổi API cũ `the1–the7`; ảnh gốc không đưa lên git. Build 0 lỗi, dữ liệu bộ bài không vào chunk trang chủ.

- [x] T28 — Thẻ bài phần 2 · thay ảnh trên các trang bằng `DECK_CARDS` và gắn 7 Mảnh Ấn với lá mới (đã chốt trong `docs/briefs/t28-the-bai.md`)
  - **Skill:** web
  - **Spec:** `docs/specs/T28.md` (Architect viết từ brief `docs/briefs/t28-the-bai.md`)
  - **Phạm vi:** tạo `content/sealCards.js` (bảng ánh xạ Mảnh Ấn → lá mới, không import); sửa `content/cardCatalog.js`, `content/chapters.js` (3 NPC cũ), `pages/HomePage.jsx`, `ui/StampRitualModal.jsx` (thẻ PNG chia sẻ + link `/ar?card=`), `ui/AtlasDeckModal.jsx`, `ui/TreasureMapModal.jsx`, `GameRoute.jsx` (1 dòng); `ExplorePage` không dùng ảnh bài cũ → không sửa; không đổi API `the1`–`the7`.
  - **Tiêu chí hoàn thành:** build 0 lỗi; `baseline-regression` và `T28-*.test.mjs` xanh; không còn trang nào dùng ảnh bài cũ trừ `the3`; ảnh lazy; chunk trang chủ tăng ≤ 20% (ghi kích thước `index-*.js` trước/sau vào HANDOFF, chuỗi lá `do-0` không có trong `index-*.js`); PNG chia sẻ ở Bàn Triện tải được, không lỗi canvas.

---

## Pha 7 · Online · Nền Tảng, Hiện Diện & Bạn Bè

- [x] T18 — Thiết kế online (CHỈ VIẾT TÀI LIỆU `docs/ONLINE_DESIGN.md`, không viết code): so sánh Firebase RTDB/Firestore với một server thời gian thực riêng (Colyseus hoặc Socket.io) cho: vị trí người chơi trong thế giới 3D, chat, bạn bè, đội, minigame. Nêu chi phí ước tính, số người tối đa mỗi phòng, rủi ro, đề xuất chọn cái nào và lý do, kế hoạch triển khai từng bước. Mình sẽ duyệt và chốt trước khi làm T19.

> **Online theo phương án 0 đồng** (brief `docs/briefs/online-0-dong.md`, mục "Phương án 0 đồng" trong `docs/ONLINE_DESIGN.md`): chỉ Firebase Spark, mọi dữ liệu online ở RTDB nhánh `online/`, rules viết vào `database.rules.json` và **không deploy** (người dùng tự deploy). Kiến trúc chung, schema và quy ước test: `docs/specs/T19.md` mục 1–4.

- [x] T19 — Lớp giao tiếp online (store + transport) và hồ sơ công khai + mã bạn
  - **Skill:** web
  - **Spec:** `docs/specs/T19.md`
  - **Phạm vi:** tạo `frontend/src/online/config.js`, `online/store/firebaseStore.js`, `online/store/memoryStore.js`, `online/transport/index.js`, `online/transport/profileService.js`, `online/logic/friendCode.js`, `online/logic/names.js`; tạo `database.rules.json` (nhánh `online/config`, `online/profiles`, `online/friendCodes` + khối dữ liệu cũ).
  - **Tiêu chí hoàn thành:** `npm --prefix frontend run build` 0 lỗi; `node --test frontend/tests/` xanh gồm `T19-*.test.mjs` (mã bạn, chuẩn hóa tên, ensureProfile qua memoryStore, giữ chỗ mã trùng); `database.rules.json` là JSON hợp lệ; chunk trang chủ không đổi kích thước quá 1% (online chỉ được import động).

- [x] T29 — Hiện diện online/offline/đang chơi nhiều tab + công tắc online
  - **Skill:** web
  - **Spec:** `docs/specs/T29.md`
  - **Phạm vi:** tạo `online/logic/presence.js`, `online/transport/presenceService.js`, `online/hooks/useOnline.js`; sửa `online/transport/index.js`, `frontend/src/game/GameRoute.jsx` (khởi động online + nút bật/tắt), `game.css`, `database.rules.json` (nhánh `online/presence`).
  - **Tiêu chí hoàn thành:** build 0 lỗi; `T29-*.test.mjs` xanh (gộp 2 tab, đóng 1 tab vẫn online, đóng cả 2 → offline, `playing` ưu tiên); `/game3d?offline` và khách chưa đăng nhập chơi solo không lỗi console; draw calls không đổi so với trước task tại `?debug&tp=lang`.

- [x] T20 — Kết bạn: tìm theo tên/mã, lời mời, danh bạ + trạng thái, chặn, chuyển bạn cũ (trong game và `/profile`)
  - **Skill:** web
  - **Spec:** `docs/specs/T20.md`
  - **Phạm vi:** tạo `online/logic/friends.js`, `online/transport/friendsService.js`, `online/hooks/useFriends.js`, `frontend/src/components/online/FriendsPanel.jsx`, `frontend/src/components/online/online.css`; sửa `online/transport/index.js`, `pages/ProfilePage.jsx`, `game/GameRoute.jsx`, `database.rules.json` (nhánh `online/friends*`, `online/blocks`).
  - **Tiêu chí hoàn thành:** build 0 lỗi; `T20-*.test.mjs` xanh (gửi/nhận/chấp nhận/từ chối/hủy/xóa bạn qua memoryStore 2 client, chặn chặn được lời mời, nhập bạn cũ chỉ lấy quan hệ hai chiều); `/profile` và `/game3d` mở được bảng Bạn bè không lỗi console.

---

## Pha 8 · Online · Chat & Nhiều Người Trong Thế Giới 3D

- [x] T21 — Chat (logic + dịch vụ): nhắn riêng 1-1 giữa bạn bè, kênh vùng đảo, giới hạn tốc độ, lọc từ, báo cáo
  - **Skill:** web
  - **Spec:** `docs/specs/T21.md`
  - **Phạm vi:** tạo `online/logic/chatFilter.js`, `online/logic/bannedWords.js`, `online/logic/rateLimit.js`, `online/transport/chatService.js`; sửa `online/transport/index.js`, `database.rules.json` (nhánh `online/chat`, `online/dm`, `online/chatMeta`, `online/reports`).
  - **Tiêu chí hoàn thành:** build 0 lỗi; `T21-*.test.mjs` xanh (cắt 240 ký tự, chặn tin < 2 s, che từ cấm có/không dấu, ẩn tin người bị chặn, chỉ lấy 30 tin mới nhất, báo cáo lưu bản sao tin); rules có kiểm `from == auth.uid`, `at == now`, độ dài và khoảng cách 2 s.

- [x] T31 — Giao diện chat trong `/game3d` (kênh Vùng / Bạn bè, báo cáo, chặn)
  - **Skill:** web
  - **Spec:** `docs/specs/T31.md`
  - **Phạm vi:** tạo `frontend/src/components/online/ChatPanel.jsx`, `online/logic/chatView.js`, `online/hooks/useChat.js`; sửa `components/online/online.css`, `game/GameRoute.jsx`.
  - **Tiêu chí hoàn thành:** build 0 lỗi; `T31-*.test.mjs` xanh (reducer `chatView`: đổi kênh theo vùng, đếm chưa đọc, giữ nháp theo kênh); gõ chữ W/A/S/D trong ô chat không làm nhân vật đi; panel thu gọn không che joystick cảm ứng ở 390×844; draw calls không đổi.

- [x] T22 — Phòng khám phá & đồng bộ vị trí (logic + dịch vụ): ghế 0..7, chọn phòng, chủ phòng, 4 Hz khi di chuyển, nội suy
  - **Skill:** game
  - **Spec:** `docs/specs/T22.md`
  - **Phạm vi:** tạo `online/logic/positionCodec.js`, `online/logic/interpolation.js`, `online/logic/roomPick.js`, `online/logic/hostElection.js`, `online/transport/roomService.js`; sửa `online/transport/index.js`, `database.rules.json` (nhánh `online/rooms`).
  - **Tiêu chí hoàn thành:** build 0 lỗi; `T22-*.test.mjs` xanh (chọn phòng còn ghế, phòng 8 người từ chối người thứ 9, chủ phòng chuyển giao khi rời, đứng yên không gửi, nội suy/ngoại suy ≤ 250 ms, dịch chuyển > 8 m thì nhảy thẳng, onDisconnect giải phóng ghế).

- [x] T32 — Hiển thị người chơi khác trong cảnh 3D (InstancedMesh, nhãn tên, bong bóng chat) + `?debug&bots=N`
  - **Skill:** game
  - **Spec:** `docs/specs/T32.md`
  - **Phạm vi:** tạo `frontend/src/game/actors/RemotePlayers.jsx`, `frontend/src/game/ui/RemoteLabels.jsx`, `online/logic/bots.js`, `online/hooks/useRoom.js`; sửa `game/world/Voyage.jsx`, `game/GameRoute.jsx`, `game.css`.
  - **Tiêu chí hoàn thành:** build 0 lỗi; `T32-*.test.mjs` xanh (bot tất định theo seed, đi trên ô `walkable`); đo `/game3d?debug&bots=7&tp=<vùng>` cả 5 vùng đều `< 90` draw calls và tăng tối đa +3 so với không bot (ghi số đo vào HANDOFF); rời `/game3d` không rò geometry (`gl.info.memory.geometries` trở về mức cũ).

---

## Pha 9 · Online · Lập Đội & Thử Thách Hợp Tác

- [x] T23 — Lập đội: tạo/mời/nhận/rời, đội trưởng chuyển giao, tối đa 4 người, bảng Đội trong game
  - **Skill:** web
  - **Spec:** `docs/specs/T23.md`
  - **Phạm vi:** tạo `online/logic/teams.js`, `online/transport/teamService.js`, `online/hooks/useTeam.js`, `frontend/src/components/online/TeamPanel.jsx`; sửa `online/transport/index.js`, `game/GameRoute.jsx`, `components/online/online.css`, `database.rules.json` (nhánh `online/teams`, `online/teamOf`, `online/teamInbox`).
  - **Tiêu chí hoàn thành:** build 0 lỗi; `T23-*.test.mjs` xanh (đội trưởng rời → người vào sớm nhất lên thay, người thứ 5 bị từ chối, lời mời quá 5 phút hết hạn, hai lời mời cùng lúc chỉ vào được 1 đội); mời bạn từ bảng Bạn bè hoạt động.

- [x] T33 — Chat đội + chấm đồng đội trên minimap + vào chung phòng với đồng đội
  - **Skill:** game
  - **Spec:** `docs/specs/T33.md`
  - **Phạm vi:** sửa `online/transport/chatService.js` (kênh `team`), `components/online/ChatPanel.jsx` (tab Đội), `game/ui/MinimapHud.jsx` (prop `teammatesRef`), `online/hooks/useRoom.js` (truyền `preferRoomIds` = phòng của đồng đội), `online/logic/teams.js` (thêm `teammateDots`), `game/GameRoute.jsx`, `database.rules.json` (nhánh `online/chat/team`).
  - **Tiêu chí hoàn thành:** build 0 lỗi; `T33-*.test.mjs` xanh (`chatService` từ chối mở/gửi kênh đội khi không là thành viên, ưu tiên phòng đồng đội khi còn ghế, lọc chấm minimap chỉ đồng đội cùng phòng); minimap hiện chấm đồng đội cùng phòng, draw calls WebGL không đổi.

- [x] T24 — Hai thử thách hợp tác: Thắp 3 Trụ Đèn Đá cùng lúc (3 người) và Rương Đồng Tâm (2 người), biên nhận thưởng một lần
  - **Skill:** game
  - **Spec:** `docs/specs/T24.md`
  - **Phạm vi:** tạo `online/logic/coop.js`, `online/transport/coopService.js`, `frontend/src/game/world/CoopSites.jsx`; sửa `online/transport/index.js`, `game/world/Voyage.jsx`, `game/GameRoute.jsx`, `game/progress/useHarborProgress.js` (thêm `grantOnlineReward`), `database.rules.json` (nhánh `online/coop`, `online/rewardClaims`).
  - **Tiêu chí hoàn thành:** build 0 lỗi; `T24-*.test.mjs` xanh (đủ 3 người trong cửa sổ 10 s → thành công, 1 người bấm 3 trụ → thất bại, nhận thưởng lần 2 cùng `claimId` bị từ chối, `grantOnlineReward` không cộng hai lần); chơi solo các câu đố T10 không đổi; draw calls `?debug&tp=doi-truc` và `?debug&tp=lang` `< 90`.

---

## Pha 10 · Online · Khung Minigame, Quiz Thẻ Bài & Đua Thuyền Nhiều Người

- [x] T25 — Khung minigame: sảnh, vào trận (≤ 8 ghế), sẵn sàng, đếm ngược, kết quả, bảng xếp hạng, chủ trận chuyển giao
  - **Skill:** web
  - **Spec:** `docs/specs/T25.md`
  - **Phạm vi:** tạo `online/logic/matchMachine.js`, `online/transport/matchService.js`, `online/hooks/useMatch.js`, `frontend/src/components/online/MatchLobby.jsx`; sửa `online/config.js` (paths), `online/transport/index.js`, `game/GameRoute.jsx`, `components/online/online.css`, `database.rules.json` (nhánh `online/matches`, `online/lobbies`, `online/leaderboards`, `online/rewardClaims` loại `match`).
  - **Tiêu chí hoàn thành:** build 0 lỗi; `T25-*.test.mjs` xanh (lobby → countdown → playing → result theo thời gian, hủy khi < 2 người, người đến muộn không vào được trận đang chạy, chủ trận rời giữa chừng → người kế tiếp chốt kết quả, xếp hạng chỉ tăng).

- [x] T34 — Minigame mẫu: Đố Vui Thẻ Bài thời gian thực (8 câu sinh từ `DECK_CARDS`)
  - **Skill:** web
  - **Spec:** `docs/specs/T34.md`
  - **Phạm vi:** tạo `online/logic/quiz.js`, `frontend/src/components/online/QuizGame.jsx`; sửa `components/online/MatchLobby.jsx` (đăng ký loại `quiz`), `online/transport/matchService.js` (gửi đáp án), `database.rules.json` (nhánh `online/matches/$id/answers`).
  - **Tiêu chí hoàn thành:** build 0 lỗi; `T34-*.test.mjs` xanh (cùng seed → cùng bộ câu trên mọi client, 4 đáp án không trùng, chấm điểm theo tốc độ, trả lời sau hạn = 0 điểm, chỉ tính lần trả lời đầu); ảnh lá bài tải lazy dạng `thumb`, dữ liệu bộ bài không vào chunk trang chủ.

- [x] T26 — Minigame Đua Thuyền Hoa Đăng nhiều người (10 cổng, 45 s, tốc độ công bằng)
  - **Skill:** game
  - **Spec:** `docs/specs/T26.md`
  - **Phạm vi:** tạo `online/logic/raceMatch.js`, `frontend/src/components/online/RaceMatchHud.jsx`; sửa `game/world/Voyage.jsx` (prop `mpRace`, tốc độ công bằng), `game/world/BoatRace.jsx` (chỉ nếu cần), `game/GameRoute.jsx` (dựng `mpRace`, `?debug&mprace`), `online/logic/matchMachine.js` (bật `race`), `components/online/MatchLobby.jsx` (loại `race`), `database.rules.json` (`.validate` của `online/matches/$match/scores` cho loại race — không tạo nhánh mới).
  - **Tiêu chí hoàn thành:** build 0 lỗi; `T26-*.test.mjs` xanh (xếp hạng theo số cổng rồi thời gian, cổng sai thứ tự không tính, số cổng chỉ tăng, bỏ nâng cấp tốc độ Sạp trong trận, 8 ô xuất phát đều `canRow`); đua solo T12 không đổi; `?debug&tp=cho-noi&bots=7` và thêm `&mprace` đều `< 90` draw calls.

---

## Pha 11 · Online · Ghép Thẻ Đối Kháng & Hoàn Thiện An Toàn

- [x] T35 — Minigame Ghép Thẻ đối kháng 2 người: lật cặp, 6 cặp (3×4) lá thường từ `DECK_CARDS` (loại `do-0`), lượt 20 s, ván 5 phút, bằng cặp là hòa (đã chốt ở `docs/specs/T35.md` mục 8)
  - **Skill:** web
  - **Spec:** `docs/specs/T35.md`
  - **Phạm vi:** tạo `online/logic/cardDuel.js`, `frontend/src/components/online/CardDuelGame.jsx`; sửa `online/logic/matchMachine.js` (bật `duel`), `components/online/MatchLobby.jsx` (loại `duel`), `online/transport/matchService.js` (`submitDuelMove`), `database.rules.json` (nhánh `online/matches/$match/duel`).
  - **Tiêu chí hoàn thành:** build 0 lỗi; `T35-*.test.mjs` xanh (bố cục tất định theo seed, lật trúng được lượt tiếp, lượt sai người bị từ chối, hết cặp → kết quả).

- [x] T27 — Hoàn thiện & an toàn online: rà rules toàn bộ nhánh `online/`, kiểm tĩnh rules, bảng kiểm thử 3 tài khoản, đo hiệu năng 8 người
  - **Skill:** web
  - **Spec:** `docs/specs/T27.md`
  - **Phạm vi:** sửa `database.rules.json`, `firebase.json` (thêm `database.rules`, không deploy); tạo `scripts/check-rules.mjs`, `docs/ONLINE_TEST_CHECKLIST.md`; sửa `scripts/playtest-harbor.mjs` (cờ `--online-perf`: đo `?debug&bots=7` cả 5 vùng, rò bộ nhớ, `?offline` không gọi `online/`); sửa tối thiểu `components/online/FriendsPanel.jsx`, `ChatPanel.jsx`, `MatchLobby.jsx`, `game/ui/RemoteLabels.jsx` chỉ khi thiếu nút Báo cáo/Chặn.
  - **Tiêu chí hoàn thành:** build 0 lỗi; `node scripts/check-rules.mjs` thoát mã 0; `T27-*.test.mjs` xanh; playtest đo 5 vùng với 7 bot đều `< 90` draw calls; `/game3d?offline` chơi solo đầy đủ; mọi nút Báo cáo/Chặn có mặt ở Bạn bè, Chat, nhãn người chơi.

---

## Pha 12 · Phút Đầu Tiên

- [x] T36 — Thêm đoạn nhập môn 3 bước do Rồng Hồng dẫn (đi tới cầu → nói chuyện NPC → mở rương đầu tiên), có nút Bỏ qua và lưu cờ đã xem
  - **Skill:** game
  - **Spec:** `canvas/documents/lo-trinh-pha-12.md`
  - **Phạm vi:** tạo `game/content/onboarding.js` (máy trạng thái thuần), `game/ui/OnboardingCoach.jsx`; sửa `GameRoute.jsx`, `useHarborProgress.js` (cờ `onboardingDone`), `game.css`
  - **Tiêu chí hoàn thành:** `T36-*.test.mjs` (bước chỉ tiến khi đủ điều kiện, Bỏ qua → done, reload giữ cờ); `/game3d?debug&fresh` thấy hướng dẫn, tài khoản cũ đã có tiến trình không bị hiện; draw calls không tăng quá +1

- [x] T37 — Sổ Hành Trình: HUD hiển thị một "mục tiêu kế tiếp" theo tiến trình, và trang sổ liệt kê Hồi 1–4 kèm X/7 Mảnh Ấn, X/15 kho báu, X/8 cá
  - **Skill:** game
  - **Spec:** `canvas/documents/lo-trinh-pha-12.md`
  - **Phạm vi:** tạo `game/content/questGuide.js` (hàm thuần `nextGoal(progress)`), `game/ui/JournalModal.jsx`; sửa `GameRoute.jsx`, `MinimapHud.jsx` (ghim mục tiêu), `game.css`
  - **Tiêu chí hoàn thành:** `T37-*.test.mjs` với ít nhất 8 trạng thái tiến trình mẫu → đúng mục tiêu; chọn mục tiêu thì minimap hiện ghim; nhánh 6 nguồn Mảnh Ấn không bao giờ trả "không có việc"

- [x] T38 — Gọn HUD: gom các nút ít dùng (âm thanh, ánh sáng, bạn bè, đội, trò chơi, hồ sơ) vào menu "Túi Hành Lý", trên mobile chỉ để tối đa 4 nút
  - **Skill:** game
  - **Spec:** `canvas/documents/lo-trinh-pha-12.md`
  - **Phạm vi:** tạo `game/ui/HudMenu.jsx`; sửa `GameRoute.jsx`, `game.css`
  - **Tiêu chí hoàn thành:** ở viewport 390×844, đếm được ≤ 4 nút nổi ngoài menu, không tràn ngang, nút chạm ≥ 44 px; `scripts/playtest-harbor.mjs` vẫn xanh (cập nhật selector nếu cần); các `aria-label` cũ còn đủ

## Pha 13 · Nhịp Thưởng & Tiến Trình

- [x] T39 — Bảng cân bằng kinh tế Xu/EXP: gom mọi mức thưởng và giá Sạp về `economy.js`, có test tổng Xu kiếm được ≥ giá đồ thiết yếu trước Hồi 3
  - **Skill:** game
  - **Spec:** `canvas/documents/lo-trinh-pha-12.md`
  - **Phạm vi:** tạo `game/content/economy.js`; sửa `treasures.js`, `fishing.js`, `boatRace.js`, `shopItems.js`, `useHarborProgress.js` (chỉ đọc hằng số)
  - **Tiêu chí hoàn thành:** `T39-*.test.mjs` mô phỏng một lượt chơi chuẩn; các test cũ T08–T13 vẫn xanh; không đổi khóa lưu `vietverse.harbor.progress.v1`

- [x] T40 — Mốc thưởng và huy hiệu: 8 huy hiệu (Tay Chèo, Ngư Ông, Thợ Săn Kho Báu…) với hiệu ứng nhận thưởng ngắn, hiện trên Hộ chiếu PNG
  - **Skill:** game
  - **Spec:** `canvas/documents/lo-trinh-pha-12.md`
  - **Phạm vi:** tạo `game/content/badges.js`; sửa `useHarborProgress.js`, `PassportModal.jsx`, `GameRoute.jsx` (toast), `useHarborSound.js` (dùng lại `play('reward')`)
  - **Tiêu chí hoàn thành:** `T40-*.test.mjs` (điều kiện từng huy hiệu, chỉ trao một lần); Hộ chiếu PNG vẫn 1080×1350 và có hàng huy hiệu; draw calls không đổi (chỉ DOM)

## Pha 14 · Hậu Truyện & Chơi Lại

- [x] T41 — Hậu Lễ hội: sau Hồi 4 mở "Lời nhờ của Bến" xoay vòng 3 việc/ngày (câu loài cá X, tìm lá bài Y, đua dưới Z giây), sinh tất định theo ngày, chơi offline được
  - **Skill:** game
  - **Spec:** `canvas/documents/lo-trinh-pha-12.md`
  - **Phạm vi:** tạo `game/content/dailyErrands.js` (seed theo ngày local); sửa `JournalModal.jsx` (từ T37), `useHarborProgress.js`
  - **Tiêu chí hoàn thành:** `T41-*.test.mjs` (cùng ngày → cùng 3 việc, khác ngày → đổi, nhận thưởng 1 lần/ngày, đổi giờ máy lùi không nhận lại); không đọc/ghi `online/`

- [x] T42 — Sổ Tay Bản Sắc: mỗi lá bài/Mảnh Ấn đã mở có trang tóm tắt 3 dòng + link đọc sâu `/explore`, đếm "đã đọc" để thưởng Lượt hỏi Rồng
  - **Skill:** game
  - **Spec:** `canvas/documents/lo-trinh-pha-12.md`
  - **Phạm vi:** sửa `AtlasDeckModal.jsx`, `content/cardCatalog.js` (chỉ thêm trường, không đổi `the1–the7`), `useHarborProgress.js`
  - **Tiêu chí hoàn thành:** `T42-*.test.mjs`; bấm link mở `/explore` đúng mục, quay lại giữ tiến trình; chunk trang chủ không tăng

## Pha 15 · Mobile, Hiệu năng & Âm thanh

- [ ] T43 — Chế độ chất lượng "Tiết kiệm" tự bật trên máy yếu (DPR ≤ 1, tắt bóng, giảm instance cỏ/trúc 50%) và công tắc thủ công trong menu
  - **Kết quả:** preview giảm 30,9–42,1% số tam giác ở năm vùng. Còn đo FPS trên điện thoại Android thật.
  - **Skill:** game
  - **Spec:** `canvas/documents/lo-trinh-pha-12.md`
  - **Phạm vi:** sửa `world/useHarborQuality.js`, `LivingWorld.jsx`, `HudMenu.jsx` (từ T38)
  - **Tiêu chí hoàn thành:** `?debug&quality=low` ở cả 5 vùng giảm tam giác ≥ 30% và draw calls không tăng; ghi số đo vào LOG; người dùng đo trên 1 điện thoại Android thật (ghi máy/FPS)

- [x] T44 — Nhạc nền ngũ cung tổng hợp bằng Web Audio theo vùng và ngày/đêm (không thêm file), crossfade 2,5 s, nhỏ lại khi mở hội thoại
  - **Skill:** game
  - **Spec:** `canvas/documents/lo-trinh-pha-12.md`
  - **Phạm vi:** tạo `game/audio/music.js`; sửa `useHarborSound.js`, `soundscape.js`
  - **Tiêu chí hoàn thành:** `T44-*.test.mjs` (chọn thang/tempo theo vùng, tất định); 4 lần ra/vào route không rò `AudioNode`; nút tắt nhạc riêng được lưu

- [x] T45 — Tách chunk và màn hình tải giấy dó có thanh tiến độ thật cho `/game3d` (lazy các modal online/minigame)
  - **Skill:** game
  - **Spec:** `canvas/documents/lo-trinh-pha-12.md`
  - **Phạm vi:** sửa `GameRoute.jsx` (React.lazy cho modal), `vite.config.*` (manualChunks), tạo `game/ui/LoadingScreen.jsx`
  - **Tiêu chí hoàn thành:** build không còn cảnh báo chunk > 500 kB của `three`, hoặc ghi lý do; chunk `/game3d` ban đầu giảm ≥ 20% (ghi trước/sau); trang chủ không import `online/`

## Pha 16 · Sẵn Sàng Đi Thi

- [x] T46 — Hoàn thiện rules để deploy: tạo `database.rules.legacy.json`, gỡ `$legacy`/W01, chạy thử trên Firebase emulator (nếu có) — NGƯỜI DÙNG TỰ DEPLOY
  - **Skill:** web
  - **Spec:** `canvas/documents/lo-trinh-pha-12.md`
  - **Phạm vi:** `database.rules.json`, tạo `database.rules.legacy.json`, `scripts/check-rules.mjs`, `docs/ONLINE_TEST_CHECKLIST.md`
  - **Tiêu chí hoàn thành:** `node scripts/check-rules.mjs` 0 lỗi 0 cảnh báo; checklist 3 tài khoản ghi kết quả; trang live không mất quyền đọc/ghi `players/{uid}` cũ (đối chiếu bản legacy)

- [x] T47 — NPC "Người Kể Chuyện Quê Mình": 3 NPC mẫu đọc từ `harborNpcs/` (dữ liệu đã duyệt) kể vấn đề văn hóa địa phương thật, gắn ô neo còn trống
  - **Skill:** game
  - **Spec:** `canvas/documents/lo-trinh-pha-12.md`
  - **Phạm vi:** dữ liệu mẫu `game/content/npcRegistry.js` (chỉ thêm, giữ API), `docs/briefs/` nội dung nguồn
  - **Tiêu chí hoàn thành:** test registry cũ T02 vẫn xanh; 3 NPC đứng đúng ô neo, hội thoại có trích nguồn; draw calls tăng ≤ +2

- [x] T48 — Chế độ Demo cho giám khảo `?demo`: tiến trình riêng tạm thời, lộ trình 5 phút có dẫn đường (đào rương → câu đố trống đồng → đặt ấn → xem Lễ hội), nút Đặt lại
  - **Skill:** game
  - **Spec:** `canvas/documents/lo-trinh-pha-12.md`
  - **Phạm vi:** tạo `game/content/demoScript.js`; sửa `useHarborProgress.js` (khóa lưu tách `…:demo`), `GameRoute.jsx`, `OnboardingCoach.jsx`
  - **Tiêu chí hoàn thành:** `T48-*.test.mjs` (demo không ghi đè tiến trình thật, không ghi RTDB); `playtest-harbor.mjs --demo` đi hết lộ trình < 6 phút, 0 lỗi console, < 90 draw calls lúc Lễ hội

- [ ] T49 — Playtest toàn tuyến và gói nộp bài: chạy đủ hồi quy, đo 5 vùng ngày/đêm/lễ hội, chụp 10 ảnh minh họa 1080p và viết `docs/SUBMISSION.md` (mô tả, timeline, minh chứng)
  - **Kết quả:** bộ ảnh, hồ sơ, 264 test và đo preview đã xong. Còn đối chiếu lượt hồi quy đầy đủ bằng Chrome CDP.
  - **Skill:** web
  - **Spec:** `canvas/documents/lo-trinh-pha-12.md`
  - **Phạm vi:** `scripts/playtest-harbor.mjs` (cờ `--screenshots`), tạo `docs/SUBMISSION.md`
  - **Tiêu chí hoàn thành:** mọi test xanh; 10 ảnh trong `docs/submission/`; bảng số đo cập nhật; checklist nộp bài khớp form (≤ 15 ảnh, JPG/PNG ≤ 5 MB)
