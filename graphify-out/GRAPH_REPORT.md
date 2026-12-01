# Graph Report - Vietverse - demo  (2026-12-01)

## Corpus Check
- 90 files · ~200,506 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 21 file(s) not represented in the graph (top: .glb 10, (none) 5, .mind 4)

## Summary
- 470 nodes · 1016 edges · 20 communities (17 shown, 3 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 31 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `611cc69f`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- Voyage.jsx
- react
- GameRoute.jsx
- ProfilePage.jsx
- Adventure.jsx
- test_ai.py
- package.json
- ExplorePage.jsx
- build_travelers.py
- playtest-harbor.mjs
- VV
- Vietverse · Quần Đảo Bến Vạn Sắc — Kế Hoạch Mở Rộng Thế Giới Mở 3D
- import.js
- playtest-expedition.mjs
- deploy
- Vietverse · Bến Vạn Sắc
- Vietverse (React + Vite Edition)
- start.sh
- data.js

## God Nodes (most connected - your core abstractions)
1. `react` - 45 edges
2. `Voyage()` - 22 edges
3. `surface()` - 21 edges
4. `App()` - 20 edges
5. `react-router-dom` - 19 edges
6. `LegacyModuleHost()` - 19 edges
7. `Journey()` - 14 edges
8. `edge()` - 14 edges
9. `three` - 13 edges
10. `Navbar()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `clickGround()` --calls--> `surface()`  [EXTRACTED]
  scripts/playtest-harbor.mjs → frontend/src/game/world/ground.js
- `pick()` --indirect_call--> `point()`  [INFERRED]
  frontend/src/game/world/Voyage.jsx → frontend/src/adventure/world.js
- `App()` --calls--> `ExplorePage()`  [EXTRACTED]
  frontend/src/App.jsx → frontend/src/pages/ExplorePage.jsx
- `App()` --calls--> `ProfilePage()`  [EXTRACTED]
  frontend/src/App.jsx → frontend/src/pages/ProfilePage.jsx
- `Adventure()` --calls--> `readGuestLook()`  [EXTRACTED]
  frontend/src/adventure/Adventure.jsx → frontend/src/game/actors/appearance.js

## Import Cycles
- None detected.

## Communities (20 total, 3 thin omitted)

### Community 0 - "Voyage.jsx"
Cohesion: 0.07
Nodes (64): @react-three/fiber@8.18.0, point(), createBannerTexture(), createSignTexture(), StoryKeeperActor(), StoryKeepers(), VietverseBrandSignage(), WorldRestoration() (+56 more)

### Community 1 - "react"
Cohesion: 0.09
Nodes (41): App(), GameRoute, PreserveQueryRedirect(), AmbientParticles(), ChatWidget(), escapeHtml(), formatMessage(), SUGGESTIONS (+33 more)

### Community 2 - "GameRoute.jsx"
Cohesion: 0.08
Nodes (28): nights, soundscape(), useHarborSound(), ATLAS_ENTRIES, CHAPTERS, Joystick(), useHelm(), CanvasBoundary (+20 more)

### Community 3 - "ProfilePage.jsx"
Cohesion: 0.10
Nodes (29): firebase@^10.14.1, Wardrobe(), AI_BACKEND_URL, app, auth, firebaseConfig, googleProvider, rtdb (+21 more)

### Community 4 - "Adventure.jsx"
Cohesion: 0.08
Nodes (24): actions, Adventure(), Journey(), close(), story(), sync(), travel(), numeral() (+16 more)

### Community 5 - "test_ai.py"
Cohesion: 0.12
Nodes (12): chat(), health(), index(), is_rate_limited(), serve_file_or_page(), ask(), find_col(), looks_corrupted() (+4 more)

### Community 6 - "package.json"
Cohesion: 0.11
Nodes (22): dependencies, react@^18.3.1, react-dom@^18.3.1, react-router-dom@^6.28.0, @react-three/drei@9.122.0, three@0.170.0, devDependencies, vite@^5.4.11 (+14 more)

### Community 7 - "ExplorePage.jsx"
Cohesion: 0.16
Nodes (19): CHAPTER_BY_ID, MVP_BY_PROVINCE, PRESS_STATION, CardThumb(), ExplorePage(), fmtNumber(), ImageSlot(), PROVINCE_LIST (+11 more)

### Community 8 - "build_travelers.py"
Cohesion: 0.18
Nodes (13): bands(), build(), build_female(), build_studio(), figure(), joint(), loft(), mascot() (+5 more)

### Community 9 - "playtest-harbor.mjs"
Cohesion: 0.15
Nodes (16): CAMERA_ANGLE, SKIFF_START, SPAWN, clickAt(), clickControl(), clickGround(), errors, ev() (+8 more)

### Community 10 - "VV"
Cohesion: 0.25
Nodes (4): el(), injectCss(), VV, open()

### Community 11 - "Vietverse · Quần Đảo Bến Vạn Sắc — Kế Hoạch Mở Rộng Thế Giới Mở 3D"
Cohesion: 0.13
Nodes (14): 1. Chẩn đoán thực trạng Giai đoạn 1–4 & Lý do cần lột xác, 2. Bản đồ Thế Giới Mở: Quần Đảo Bến Vạn Sắc (`140m × 140m`), 3.1. Hệ thống Truy Tìm Kho Báu 3D (*Treasure Hunt* — Trụ cột mới!), 3.2. Các Câu Đố Môi Trường 3D (*Environmental Puzzles*), 3.3. Hoạt Động Ngoài Trời Thư Giãn & Chơi Lại Nhiều Lần, 3. Hệ thống Lối Chơi & Thử Thách Mở Rộng (Chơi trực tiếp trong 3D), 4. Cốt Truyện 4 Hồi Có Chiều Sâu: *"Bí Ẩn 7 Mảnh Ấn & Cơn Sương Lãng Quên"*, 5. Kiến Trúc NPC Mở Rộng Dễ Dàng (Cho NPC Bạn Sẽ Tạo Thêm Sau) (+6 more)

### Community 12 - "import.js"
Cohesion: 0.16
Nodes (11): admin, FILES, fs, fsdb, importCollection(), importRealtimeDb(), path, readJson() (+3 more)

### Community 13 - "playtest-expedition.mjs"
Cohesion: 0.27
Nodes (9): choose(), click(), evaluate(), replies, send(), socket, tab, tabs (+1 more)

### Community 14 - "deploy"
Cohesion: 0.20
Nodes (9): build, builder, deploy, healthcheckPath, healthcheckTimeout, restartPolicyMaxRetries, restartPolicyType, startCommand (+1 more)

### Community 15 - "Vietverse · Bến Vạn Sắc"
Cohesion: 0.20
Nodes (9): 1. Điểm tích hợp đã kiểm tra, 2. Câu chuyện, thương hiệu và vòng chơi, 3. Cảnh, camera và danh mục asset, 4. Thông số dựng thử cho nước và ánh sáng, 5. Giao diện và lưu tiến trình, 6. Bốn giai đoạn thực hiện và duyệt bản chơi, Bố cục mã nguồn đề xuất, Thư viện (+1 more)

### Community 16 - "Vietverse (React + Vite Edition)"
Cohesion: 0.40
Nodes (4): Build & Deploy lên Firebase, Chạy phát triển (Local), Cấu trúc thư mục, Vietverse (React + Vite Edition)

## Knowledge Gaps
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `Voyage.jsx`, `GameRoute.jsx`, `ProfilePage.jsx`, `Adventure.jsx`, `package.json`, `ExplorePage.jsx`?**
  _High betweenness centrality (0.201) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `Voyage()` (e.g. with `onWheel()` and `pick()`) actually correct?**
  _`Voyage()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **Should `Voyage.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06842105263157895 - nodes in this community are weakly interconnected._
- **Why does `surface()` connect `Voyage.jsx` to `playtest-harbor.mjs`?**
  _High betweenness centrality (0.038) - this node is a cross-community bridge._
- **Should `react` be split into smaller, more focused modules?**
  _Cohesion score 0.08978174603174603 - nodes in this community are weakly interconnected._
- **Why does `three` connect `package.json` to `Voyage.jsx`, `GameRoute.jsx`, `ProfilePage.jsx`, `Adventure.jsx`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Should `GameRoute.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08478513356562137 - nodes in this community are weakly interconnected._