# AGENTS.md — Quy Ước Làm Việc Cho AI Agent (Vietverse · Bến Vạn Sắc)

> File hướng dẫn chuẩn tại thư mục gốc `e:\Vietverse\Vietverse - demo` cho mọi agent (Claude Code, Antigravity…) khi phát triển tiếp thế giới mở 3D `/game3d`.

---

## 0. Một agent phụ trách trọn quy trình

Một agent đọc lộ trình, viết spec khi cần, thực hiện, kiểm thử và tự rà thay đổi trong cùng phiên. Dùng skill `vietverse-game3d` hoặc `vietverse-web` theo công việc.

- `start-autopilot.bat` chạy một phiên Codex cho các task sẵn sàng và gửi tiến độ qua ntfy. Tạo file `STOP` ở thư mục gốc để dừng.
- `orchestrator.ps1 -Feature "mô tả" -PlanOnly` tạo lộ trình và spec.
- Quy trình tự động chỉ làm việc trên `demo-react`. Chủ dự án thực hiện commit, push và deploy khi cần.

### Định dạng task trong `TASKS.md`
```
- [ ] Txx — Tiêu đề ngắn
  - **Skill:** game | web
  - **Spec:** `docs/specs/Txx.md`
  - **Phạm vi:** các file tạo/sửa
  - **Tiêu chí hoàn thành:** điều kiện đo được
```
Mỗi `## Pha …` là một lô. Task chờ người dùng quyết định để `- [~]`.

### Kiểm thử
`node --test "frontend/tests/*.test.mjs"` dùng `node:test` có sẵn. Logic game đặt ở module JS thuần để mô phỏng headless. Giao diện và cảnh 3D kiểm bằng `scripts/playtest-harbor.mjs` hoặc công cụ playtest của OhMyGame.

---

## 1. Lệnh Chạy & Kiểm Thử Chuẩn

Chạy từ thư mục gốc `e:\Vietverse\Vietverse - demo`:

```bash
# Cài dependencies (chỉ chạy khi chưa có node_modules)
npm --prefix frontend install

# Chạy môi trường dev local (Vite)
npm --prefix frontend run dev

# Build production (BẮT BUỘC pass 0 lỗi trước mỗi lần commit)
npm --prefix frontend run build

# Xem thử bản build production local
npm --prefix frontend run preview

# Chạy kiểm thử tự động trình duyệt (khi có preview + Chrome CDP)
node scripts/playtest-harbor.mjs
```

### Đường dẫn kiểm thử nhanh trên trình duyệt
- Chơi thường: `/game3d`
- Chế độ đo hiệu năng (từ task `T01`): `/game3d?debug`
- Dịch chuyển nhanh tới 5 vùng đảo (từ task `T01`):
  - `/game3d?debug&tp=lang`
  - `/game3d?debug&tp=doi-truc`
  - `/game3d?debug&tp=hai-dang`
  - `/game3d?debug&tp=cho-noi`
  - `/game3d?debug&tp=dao-suong-mu`

---

## 2. Cấu Trúc Thư Mục `frontend/src/game/`

```text
frontend/src/game/
├── GameRoute.jsx            # Entry route /game3d, Canvas, HUD & điều phối modal
├── game.css                 # Toàn bộ style Sơn Mài & Giấy Dó cho /game3d
├── actors/
│   ├── Travelers.jsx        # Rig procedural dự phòng (Explorer + LittleDragon)
│   ├── GlbTravelers.jsx     # Loader GLB (traveler, traveler-female, vietverse) + gắn phụ kiện
│   ├── StoryKeepers.jsx     # Bảng hiệu Vietverse, cờ phướn, Bàn Triện & hồi sinh cảnh quan
│   ├── NpcManager.jsx       # [V2] Sinh NPC tự động từ npcRegistry + RTDB harborNpcs/
│   ├── ShopAccessories.jsx  # [V2] Mô hình phụ kiện Sạp: nón, đèn lồng, khăn & vòng cổ Rồng Hồng
│   ├── appearance.js        # Tùy chọn ngoại hình đồng bộ với /profile#nhan-vat
│   └── usePlayerLook.js     # Đọc/lắng nghe ngoại hình người chơi (guest & Firebase)
├── audio/
│   ├── soundscape.js        # [V2] Lớp âm môi trường theo vùng (nước, dế, gió, chim, lá tre, cọc gỗ)
│   └── useHarborSound.js    # Web Audio tổng hợp (sóng sông, dế đêm, bước chân, triện, radar)
├── content/
│   ├── boatRace.js          # [V2] Hằng số đường đua Thuyền Hoa Đăng (45s, cổng, dải tăng tốc, thưởng)
│   ├── cardCatalog.js       # [V2] Danh mục lá bài (hiện the1–the7; T17 mở rộng từ cards.csv)
│   ├── chapters.js          # Cốt truyện 3 tuyến MVP, 7 Mảnh Ấn & Địa đồ 36 vùng
│   ├── npcAnchors.js        # [V2] 12 ô neo NPC chuẩn hóa trên 5 vùng đảo
│   ├── npcRegistry.js       # [V2] Registry NPC mặc định + đọc thêm từ RTDB harborNpcs/
│   ├── treasures.js         # [V2] Dữ liệu 15 kho báu 3D & 3 Mảnh Bản Đồ Cổ
│   ├── fishing.js           # [V2] 8 loài cá Việt Nam & chai thư ký ức
│   └── shopItems.js         # [V2] Vật phẩm Sạp Làng (trang phục + phụ kiện Rồng Hồng)
├── controls/
│   └── input.jsx            # Bàn phím (WASD, Shift, Space, E, F, N, 1-4) & Joystick cảm ứng
├── folk/                    # [V2] Sảnh Hội Làng (overlay Canvas riêng, toạ độ đồng bộ quanh (70,70)) & 4 trò dân gian
│   ├── folkGames.js         # Danh mục trò, ô đứng (giữ 5s → truyền tống), quy đổi toạ độ sảnh, kỷ lục
│   ├── oAnQuan.js / danhKhang.js / rongRan.js / bitMat.js  # Luật thuần (test ở tests/folk-games.test.mjs)
│   ├── FolkHall.jsx         # Điều phối sảnh ↔ trận, truyền tống, thưởng 1 lần/ngày/trò
│   ├── LobbyScene.jsx       # Sân đình: cây đa, giếng, trống, 4 ô đứng, người chơi online
│   ├── *Game.jsx            # Cảnh 3D từng trò (Ô Ăn Quan nhìn từ trên xuống, Đánh Khăng, Rồng Rắn, Bịt Mắt)
│   ├── FolkProps.jsx / folkAudio.js / rng.js / folk.css
├── progress/
│   └── useHarborProgress.js # Lưu tiến trình localStorage + giao dịch Firebase RTDB players/{uid}
├── ui/
│   ├── ChallengeModal.jsx   # Hội thoại, 3 kiểu thử thách, kiểm chứng & Hỏi Rồng Hồng
│   ├── StampRitualModal.jsx # Nghi thức Dập Triện Rồng Vàng & xuất thẻ PNG
│   ├── AtlasDeckModal.jsx   # Bộ bài Bản Sắc Việt & Địa đồ 36 tỉnh thành/hải đảo
│   ├── DebugOverlay.jsx     # [V2] Hiển thị FPS, draw calls, triangles & nút dịch chuyển nhanh
│   ├── MinimapHud.jsx       # [V2] Minimap giấy dó mực tàu 5 đảo (Canvas 2D)
│   ├── TreasureMapModal.jsx # [V2] Ghép 3 Mảnh Bản Đồ Kho Báu vẽ tay
│   ├── FishingBar.jsx       # [V2] Thanh canh nhịp câu cá / vớt chai thư
│   ├── HarborActivityDialog.jsx # [V2] Khung hộp thoại dùng chung cho các hoạt động
│   ├── ShopModal.jsx        # [V2] Sạp Phụ Kiện Nhân Vật & Rồng Hồng
│   └── PassportModal.jsx    # [V2] Hộ Chiếu Nhà Thám Hiểm Vietverse (PNG 1080×1350)
└── world/
    ├── ground.js            # Hàm bề mặt & va chạm V1 (giữ làm cầu tương thích cho V2)
    ├── terrain.js           # [V2] Heightfield 140m×140m 5 đảo, Cầu Vòm Cao, điều hướng thuyền
    ├── Harbor.jsx           # Kiến trúc bến trung tâm & xưởng in
    ├── Archipelago.jsx      # [V2] Lưới địa hình 5 vùng đảo & công trình đặc trưng
    ├── Water.jsx            # Shader nước GLSL (độ sâu, bọt bờ/cọc, gợn sóng, phản chiếu đèn)
    ├── LivingWorld.jsx      # Cây/lau sậy instanced theo gió, thuyền nan, cá koi, hạt VFX
    ├── MemoryInk.jsx        # Dấu Mực Ẩn chỉ hiện trong vùng sáng Đèn Lồng ban đêm
    ├── Treasures.jsx        # [V2] 15 gò cát/rương kho báu 3D & hiệu ứng mở rương
    ├── Puzzles.jsx          # [V2] Trống Đồng, 3 Trụ Đèn Đá, Hải Đăng Đông, Đom Đóm Dẫn Đường
    ├── puzzleActivity.js    # [V2] Dữ liệu & logic câu đố (vị trí trụ đèn, vật phẩm hải đăng, bậc thang)
    ├── BoatRace.jsx         # [V2] Đường đua Thuyền Hoa Đăng 45 giây
    ├── storySites.js        # Đạo cụ 3 trạm cốt truyện MVP
    ├── useHarborQuality.js  # Điều chỉnh DPR & shadow thích ứng theo FPS trên mobile
    └── Voyage.jsx           # Vòng lặp 3D chính (ánh sáng, vật lý, Rồng Hồng AI, camera)
```

---

## 3. Quy Tắc Bắt Buộc Cho Mọi Lần Chạy Agent

1. **Phạm vi công việc:**
   - **Chạy tự động:** Đọc phạm vi trong lời giao việc và `TASKS.md`. Làm các task được giao theo thứ tự từ trên xuống trong một phiên.
   - **Được giao trực tiếp trong chat:** Chỉ làm việc người dùng giao. Khi xong task trong `TASKS.md` thì tự đánh dấu `[x]` và ghi `LOG.md` theo mục 7–8. Chỉ commit hoặc push khi người dùng yêu cầu.
   - Không tự làm task đang `[~]` (chờ người dùng) khi chưa được mở.
2. **Không cài thư viện mới khi chưa thật sự cần:** Giữ nguyên hệ gói hiện có (`react 18.3.1`, `vite 5.4.21`, `three 0.170.0`, `@react-three/fiber 8.18.0`, `@react-three/drei 9.122.0`, `firebase 10.14.1`).
3. **Không xóa file:** Tuyệt đối không xóa file cũ trong dự án; khi nâng cấp (ví dụ `ground.js` → `terrain.js`), giữ lại export tương thích ngược.
4. **Ngân sách draw call:**
   - **V1 (`/game3d`):** có baseline **118 draw calls** tại Cầu tre — **không được tăng**.
   - **V2 (route mới):** phải **dưới 90 draw calls** (`gl.info.render.calls < 90`) khi đo tại các điểm `?debug&tp=`.
   - Ghi rõ **số đo** và **vị trí đo** vào `LOG.md` sau mỗi task.
   - Ưu tiên `InstancedMesh` và `mergeGeometries`, giải phóng (`dispose`) mọi geometry/texture/material tự tạo khi unmount. Mỗi file `.glb` bắt buộc **dưới 2 MB**.
5. **Thẩm mỹ Sơn Mài & Giấy Dó:** Dùng trực tiếp biến CSS trong `frontend/src/styles/tokens.css` (`#8E191B`, `#FAF7F0`, `#F5EFE4`, `#1C1513`, `#9C7A3C`, `#235C47`, `Playfair Display`, `Be Vietnam Pro`). Không dùng hiệu ứng neon vàng/cam gắt.
6. **An toàn nhánh Git & phạm vi workspace:** Chỉ làm việc trong `e:\Vietverse\Vietverse - demo` trên nhánh `demo-react`. Không bao giờ đụng vào `e:\Vietverse\Vietverse`, nhánh `master`, hay kênh live `vvss-b7a49.web.app`. Cấm `git push --force`.
7. **Kiểm tra build trước khi commit:** Luôn chạy `npm --prefix frontend run build` đạt `0` lỗi trước khi đánh dấu `- [x]` trong `TASKS.md` và commit. Sau khi commit, kiểm tra `git log -1` thật sự là commit vừa tạo (không chỉ dựa vào dấu `[x]` trong `TASKS.md`).
8. **Bắt buộc ghi nhật ký vào `LOG.md`:** Sau khi hoàn thành task, nối thêm một mục ngắn vào cuối `LOG.md` gồm:
   - Thời gian & mã task (`T01`…`T27`, hoặc dải `Txx..Tyy` nếu làm theo lô)
   - Tóm tắt ngắn những gì đã làm & danh sách file chính
   - Kết quả build + số đo FPS / draw calls / tam giác và vị trí đo (nếu áp dụng)
   - Ghi chú quan trọng cho task tiếp theo.
