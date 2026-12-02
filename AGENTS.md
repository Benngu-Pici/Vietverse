# AGENTS.md — Quy Ước Làm Việc Cho AI Agent (Vietverse · Bến Vạn Sắc)

> File hướng dẫn chuẩn tại thư mục gốc `e:\Vietverse\Vietverse - demo` cho mọi agent (Claude Code, Antigravity…) khi phát triển tiếp thế giới mở 3D `/game3d`.

---

## 0. Phân Vai Agent

| # | Agent | Chạy bằng | Model (AGY) | Định nghĩa | Đầu ra | Được sửa |
|---|---|---|---|---|---|---|
| 1 | **Architect / Orchestrator** | Claude Code | — | `.claude/agents/architect.md` | Task trong `TASKS.md` + spec interface/schema `docs/specs/Txx.md` | `TASKS.md`, `docs/specs/` |
| 2 | **Builder / Coder** | Claude Code | — | `.claude/agents/builder.md` + skill `.claude/skills/vietverse-game3d` hoặc `vietverse-web` | Code + `HANDOFF.md` | Code trong phạm vi task |
| 3 | **QA / Tester** (TDD) | Antigravity | `Orchestrator (Neon)` (`gemini-pro-orchestrator-neon` → executor `Gemini 4 Hydrogen`; subagent tier: `flash`) | `.agents/agents/qa-tester.md` | Test `frontend/tests/Txx*.test.mjs` (trước khi code) + `QA_REPORT.md` PASS/FAIL (sau khi code) | Chỉ file test |
| 4 | **Reviewer / Auditor** | Antigravity | `Claude Opus 5.5 (High)` (`claude-opus-5-5-high`; subagent tier: `pro`) | `.agents/agents/reviewer.md` | Báo cáo + `VERDICT: PASS/FAIL` (in ra log) | Không sửa gì (chỉ đọc) |

### Quy tắc định tuyến model Antigravity (Model Routing)
- **Tác vụ lớn / cần tốc độ (test, build, quét nhiều file):** Dùng `Orchestrator (Neon)` (`gemini-pro-orchestrator-neon`) để lập kế hoạch/chia việc và tự động giao phần viết/chạy test nhanh cho `Gemini 4 Hydrogen` (mặc định của `qa-tester`, cài trong `agy-settings.json`, `orchestrator.ps1`, `agent.ps1`).
- **Kiến trúc / thuật toán phức tạp / UI / refactor / rà lỗi bảo mật & hiệu năng / terminal phức tạp:** Dùng `Claude Opus 5.5 (High)` (`claude-opus-5-5-high`) để đạt độ chính xác cao hơn (mặc định của `reviewer`, cài trong `agy-settings-review.json`, `orchestrator.ps1`, `agent.ps1`).
- Có thể ghi đè model khi chạy: `orchestrator.ps1 -QaModel gemini-4-hydrogen-high -ReviewModel claude-opus-5-5-medium` hoặc `.\agent.ps1 qa "..." -Model ...`.

**Luồng một lô** (`orchestrator.ps1`): Architect viết spec còn thiếu → QA viết test (đỏ) → Builder code tới khi test + build xanh → QA kiểm thử (headless) → Reviewer rà. Nếu QA hoặc Reviewer `FAIL`: Builder sửa theo `QA_REPORT.md`/`REVIEW.md`, tối đa 2 vòng. Khi cả hai `PASS`, **chính script** (không phải agent) đánh dấu `[x]`, ghi `LOG.md`, deploy kênh preview `demo-react`, commit và push `demo-react`.

- **Không agent nào chạy git ghi hay deploy.** Quyền lệnh của Antigravity nằm ở `agy-settings.json` (QA) và `agy-settings-review.json` (Reviewer), truyền qua `--settings` cho từng phiên.
- **Skill tách theo loại task:** task ghi `Skill: game` chỉ dùng `vietverse-game3d` (vòng lặp cập nhật, bộ nhớ, draw call); `Skill: web` chỉ dùng `vietverse-web` (đồng bộ dữ liệu, SEO, tải trang).
- **Lệnh chạy:**
  - Chạy các lô sẵn sàng: `start-autopilot.bat` (hoặc `orchestrator.ps1`).
  - Lên kế hoạch tính năng mới rồi dừng để duyệt: `orchestrator.ps1 -Feature "mô tả" -PlanOnly`.
  - Không deploy: thêm `-NoDeploy`. Dừng an toàn: tạo file `STOP` ở thư mục gốc.
- Luồng cũ (Codex/Claude viết code, Antigravity duyệt rồi tự commit/push) giữ ở `orchestrator-legacy.ps1`, `prompts/claude.md`, `prompts/codex.md`, `prompts/agy.md`, `prompts/agy-code.md` để tham khảo.

### Định dạng task trong `TASKS.md` (Architect viết)
```
- [ ] Txx — Tiêu đề ngắn
  - **Skill:** game | web
  - **Spec:** `docs/specs/Txx.md`
  - **Phạm vi:** các file tạo/sửa
  - **Tiêu chí hoàn thành:** điều kiện đo được
```
Mỗi `## Pha …` là một lô. Task chờ người dùng quyết định để `- [~]`.

### Kiểm thử
`node --test frontend/tests/` (dùng `node:test` có sẵn, không cài thư viện). Logic game đặt ở file `.js` thuần để test mô phỏng headless; giao diện và cảnh 3D kiểm bằng `scripts/playtest-harbor.mjs` trên Chrome headless.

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
   - **Chạy tự động (có `BATCH_PLAN.md`):** Đọc `BATCH_PLAN.md` và `TASKS.md`, thực hiện trọn vẹn toàn bộ các task `- [ ]` được giao trong lô hiện tại theo đúng thứ tự từ trên xuống. Làm theo prompt của vai trò mình ở mục 0.
   - **Được giao trực tiếp trong chat (không có `BATCH_PLAN.md`):** Chỉ làm đúng việc người dùng giao. Khi xong task trong `TASKS.md` thì tự đánh dấu `[x]` và ghi `LOG.md` (quy tắc 7–8). Chỉ commit/push khi người dùng yêu cầu.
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
