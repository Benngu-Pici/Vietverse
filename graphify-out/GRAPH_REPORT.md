# Graph Report - Vietverse - demo  (2026-12-03)

## Corpus Check
- 200 files · ~326,236 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 26 file(s) not represented in the graph (top: .glb 10, (none) 5, .mind 4)

## Summary
- 1458 nodes · 3143 edges · 95 communities (86 shown, 9 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 132 edges (avg confidence: 0.91)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `93e6cb0d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- ground.js
- react
- GameRoute.jsx
- package.json
- T19 · Lớp giao tiếp online (store + transport) và hồ sơ công khai + mã bạn
- test_ai.py
- Adventure.jsx
- vvLearn.js
- build_travelers.py
- playtest-harbor.mjs
- VV
- Vietverse · Quần Đảo Bến Vạn Sắc — Kế Hoạch Mở Rộng Thế Giới Mở 3D
- import.js
- convert-cards.mjs
- deploy
- Vietverse · Bến Vạn Sắc
- Vietverse (React + Vite Edition)
- start.sh
- data.js
- LivingWorld.jsx
- Voyage.jsx
- surface
- T25 · Khung minigame: sảnh, vào trận (≤ 8 ghế), sẵn sàng, đếm ngược, kết quả, bảng xếp hạng, chủ trận chuyển giao
- verify-t04-terrain.mjs
- soundscape
- chapters.js
- ChallengeModal.jsx
- orchestrator.ps1
- Archipelago.jsx
- useHarborProgress.js
- terrain.js
- neo4j
- T21 · Chat (logic + dịch vụ): nhắn riêng 1-1, kênh vùng đảo, giới hạn tốc độ, lọc từ, báo cáo
- BoatRace.jsx
- MinimapHud.jsx
- T22 · Phòng khám phá & đồng bộ vị trí (logic + dịch vụ)
- fishing.js
- puzzleActivity.js
- cardCatalog.js
- verify-t02-registry.mjs
- orchestrator-legacy.ps1
- T29 · Hiện diện online/offline/đang chơi nhiều tab + công tắc online
- NpcManager.jsx
- T32 · Hiển thị người chơi khác trong cảnh 3D (InstancedMesh, nhãn tên, bong bóng chat) + `?debug&bots=N`
- Vietverse · Kỹ năng Game 3D
- T33 · Chat đội + chấm đồng đội trên minimap + vào chung phòng với đồng đội
- TreasureMapModal.jsx
- AGENTS.md — Quy Ước Làm Việc Cho AI Agent (Vietverse · Bến Vạn Sắc)
- profileService.js
- config.js
- QA / Tester · Vietverse Bến Vạn Sắc
- Reviewer / Auditor · Vietverse Bến Vạn Sắc
- LOG — Nhật Ký Tiến Độ Mở Rộng Quần Đảo Bến Vạn Sắc (V2)
- presence.js
- architect.md
- builder.md
- agy.md
- CLAUDE.md
- chatService.js
- GlbTravelers.jsx
- T31 · Giao diện chat trong `/game3d` (kênh Vùng / Bạn bè, báo cáo, chặn)
- npcRegistry.js
- bridgeDeckHeight
- Brief · Online T19–T27 theo phương án 0 đồng (người dùng chốt 2026-12-02)
- P7-online-regression.test.mjs
- FriendsPanel.jsx
- ProfilePage.jsx
- three
- react-router-dom
- memoryStore.js
- storySites.js
- useOnline
- ChatPanel.jsx
- index.js
- roomService.js
- Vietverse · Kỹ năng Web
- ONLINE_DESIGN.md
- T35 · Minigame Ghép Thẻ đối kháng 2 người — **ĐANG CHỜ NGƯỜI DÙNG CHỐT LUẬT** (`[~]`)
- bots.js
- T26 · Minigame Đua Thuyền Hoa Đăng nhiều người (10 cổng, 45 s, tốc độ công bằng)
- nameKey
- firebase.js
- playtest-expedition.mjs
- T27 · Hoàn thiện & an toàn online: rà rules toàn bộ nhánh `online/`, kiểm tĩnh rules, bảng kiểm thử 3 tài khoản, đo hiệu năng 8 người
- friends.js
- three
- ExplorePage.jsx
- T20 · Kết bạn: tìm theo tên/mã, lời mời, danh bạ + trạng thái, chặn, chuyển bạn cũ
- @react-three/fiber

## God Nodes (most connected - your core abstractions)
1. `react` - 66 edges
2. `terrainHeight()` - 45 edges
3. `Voyage()` - 44 edges
4. `GameRoute()` - 40 edges
5. `surface()` - 30 edges
6. `colorPart()` - 26 edges
7. `finishParts()` - 25 edges
8. `react-router-dom` - 21 edges
9. `App()` - 20 edges
10. `three` - 20 edges

## Surprising Connections (you probably didn't know these)
- `Ước tính băng thông (hạn Spark 10 GB tải xuống/tháng, 100 kết nối đồng thời)` --references--> `useHarborProgress()`  [INFERRED]
  docs/ONLINE_DESIGN.md → frontend/src/game/progress/useHarborProgress.js
- `4. Thưởng vào ví hiện có — `useHarborProgress.js`` --references--> `useHarborProgress()`  [INFERRED]
  docs/specs/T24.md → frontend/src/game/progress/useHarborProgress.js
- `2026-12-01 15:54 · T07 — Minimap giấy dó mực tàu (`MinimapHud.jsx`)` --references--> `terrainHeight()`  [INFERRED]
  LOG.md → frontend/src/game/world/terrain.js
- `Pha 2 · Địa Hình Thế Giới Mở V2 (`140m × 140m`), Cầu Vòm Cao & Minimap` --references--> `terrainHeight()`  [INFERRED]
  TASKS.md → frontend/src/game/world/terrain.js
- `2026-12-01 17:19 · T08..T10 (hoàn tất Pha 3) — 15 Kho Báu 3D, Radar Rồng Hồng, Bản Đồ Xé Mảnh & 4 Câu Đố Môi Trường` --references--> `TreasureMapModal()`  [INFERRED]
  LOG.md → frontend/src/game/ui/TreasureMapModal.jsx

## Import Cycles
- None detected.

## Communities (95 total, 9 thin omitted)

### Community 0 - "ground.js"
Cohesion: 0.12
Nodes (23): bankHeight(), bankRings, BRIDGE_END, bridgePosts, CAMERA_ANGLE, canRow(), clearLine(), deckHeight() (+15 more)

### Community 1 - "react"
Cohesion: 0.21
Nodes (16): App(), GameRoute, PreserveQueryRedirect(), LegacyModuleHost(), RouteTransition(), AdminArPage(), AdminDashboardPage(), AdminExplorePage() (+8 more)

### Community 2 - "GameRoute.jsx"
Cohesion: 0.11
Nodes (23): 4. UI — `frontend/src/components/online/RaceMatchHud.jsx`, usePlayerLook(), countFishingHauls(), getDefaultNpcs(), subscribeHarborNpcs(), Joystick(), useHelm(), CanvasBoundary (+15 more)

### Community 3 - "package.json"
Cohesion: 0.10
Nodes (23): dependencies, firebase@^10.14.1, react@^18.3.1, react-dom@^18.3.1, react-router-dom@^6.28.0, @react-three/drei@9.122.0, @react-three/fiber@8.18.0, three@0.170.0 (+15 more)

### Community 4 - "T19 · Lớp giao tiếp online (store + transport) và hồ sơ công khai + mã bạn"
Cohesion: 0.11
Nodes (17): 1. Kiến trúc chung, 2. Interface `OnlineStore` (cả firebaseStore và memoryStore cài đúng), 3. Quy ước dữ liệu & rules, 4. Quy ước kiểm thử (QA), 5.1 `online/config.js`, 5.2 `online/logic/friendCode.js`, 5.3 `online/logic/names.js`, 5.4 Schema RTDB (+9 more)

### Community 5 - "test_ai.py"
Cohesion: 0.12
Nodes (12): chat(), health(), index(), is_rate_limited(), serve_file_or_page(), ask(), find_col(), looks_corrupted() (+4 more)

### Community 6 - "Adventure.jsx"
Cohesion: 0.18
Nodes (14): actions, Adventure(), Journey(), close(), interact(), story(), sync(), travel() (+6 more)

### Community 7 - "vvLearn.js"
Cohesion: 0.42
Nodes (8): findRelated(), key(), learnUrl(), matchScore(), norm(), readQuery(), relatedScore(), toArr()

### Community 8 - "build_travelers.py"
Cohesion: 0.17
Nodes (15): ao_dai(), bands(), build(), build_female(), build_studio(), figure(), hair_cap(), joint() (+7 more)

### Community 9 - "playtest-harbor.mjs"
Cohesion: 0.14
Nodes (31): at(), [base = 'http://127.0.0.1:5195', port = '9338', dayScreenshot, festivalScreenshot], click(), clickControl(), clickGround(), closeWithEscape(), downloads, errors (+23 more)

### Community 10 - "VV"
Cohesion: 0.25
Nodes (4): el(), injectCss(), VV, open()

### Community 11 - "Vietverse · Quần Đảo Bến Vạn Sắc — Kế Hoạch Mở Rộng Thế Giới Mở 3D"
Cohesion: 0.12
Nodes (15): 1. Chẩn đoán thực trạng Giai đoạn 1–4 & Lý do cần lột xác, 2. Bản đồ Thế Giới Mở: Quần Đảo Bến Vạn Sắc (`140m × 140m`), 3. Bảng Ánh Xạ 7 Mảnh Ấn Bản Sắc ↔ 7 Lá Bài Vietverse (`the1`–`the7`), 4.1. Hệ thống Truy Tìm Kho Báu 3D (*Treasure Hunt*), 4.2. Các Câu Đố Môi Trường 3D (*Environmental Puzzles*), 4.3. Hoạt Động Ngoài Trời Thư Giãn & Chơi Lại, 4. Hệ thống Lối Chơi & Thử Thách Mở Rộng (Chơi trực tiếp trong 3D), 5. Cốt Truyện 4 Hồi: *"Bí Ẩn 7 Mảnh Ấn & Cơn Sương Lãng Quên"* (+7 more)

### Community 12 - "import.js"
Cohesion: 0.16
Nodes (11): admin, FILES, fs, fsdb, importCollection(), importRealtimeDb(), path, readJson() (+3 more)

### Community 13 - "convert-cards.mjs"
Cohesion: 0.14
Nodes (10): COLORS, files, OUT, require, ROOT, seen, sharp, SIZES (+2 more)

### Community 14 - "deploy"
Cohesion: 0.20
Nodes (9): build, builder, deploy, healthcheckPath, healthcheckTimeout, restartPolicyMaxRetries, restartPolicyType, startCommand (+1 more)

### Community 15 - "Vietverse · Bến Vạn Sắc"
Cohesion: 0.20
Nodes (9): 1. Điểm tích hợp đã kiểm tra, 2. Câu chuyện, thương hiệu và vòng chơi, 3. Cảnh, camera và danh mục asset, 4. Thông số dựng thử cho nước và ánh sáng, 5. Giao diện và lưu tiến trình, 6. Bốn giai đoạn thực hiện và duyệt bản chơi, Bố cục mã nguồn đề xuất, Thư viện (+1 more)

### Community 16 - "Vietverse (React + Vite Edition)"
Cohesion: 0.40
Nodes (4): Build & Deploy lên Firebase, Chạy phát triển (Local), Cấu trúc thư mục, Vietverse (React + Vite Edition)

### Community 20 - "LivingWorld.jsx"
Cohesion: 0.13
Nodes (28): PlacedSeals(), AtmosphereParticles(), BambooGrove(), COLOR, DUMMY, EffectParticles(), FESTIVAL_COLORS, FestivalLights() (+20 more)

### Community 21 - "Voyage.jsx"
Cohesion: 0.13
Nodes (25): 3. Nối vào cảnh — `Voyage.jsx`, `BoatRace.jsx`, raceBoostAt(), fishingCatch(), treasureIsUnlocked(), treasureIsVisible(), createPuzzleActivity(), isOnBridge(), isWading() (+17 more)

### Community 22 - "surface"
Cohesion: 0.19
Nodes (15): createBannerTexture(), createSignTexture(), StoryKeepers(), VietverseBrandSignage(), WorldRestoration(), accessoryShop, cabins, Harbor() (+7 more)

### Community 23 - "T25 · Khung minigame: sảnh, vào trận (≤ 8 ghế), sẵn sàng, đếm ngược, kết quả, bảng xếp hạng, chủ trận chuyển giao"
Cohesion: 0.15
Nodes (12): 1. Hằng số — `online/logic/matchMachine.js`, 2. Schema RTDB, 3.1 Hàm trạng thái, 3.2 Plugin & việc của chủ trận, 3. Logic thuần — `online/logic/matchMachine.js`, 4. `online/transport/matchService.js`, 5. Hook `online/hooks/useMatch.js`, 6. UI — `frontend/src/components/online/MatchLobby.jsx` (+4 more)

### Community 24 - "verify-t04-terrain.mjs"
Cohesion: 0.09
Nodes (25): BOAT_HEADROOM, canRow(), DRY_LAND_HEIGHT, isInMistBarrier(), isMistBlocked(), anchorReport, eastArch, eastLanding (+17 more)

### Community 25 - "soundscape"
Cohesion: 0.10
Nodes (24): makeAmbience(), makeEffectNoise(), NIGHT_LEVEL, REGION_MIX, soundscape(), noise(), notes(), tone() (+16 more)

### Community 26 - "chapters.js"
Cohesion: 0.18
Nodes (18): ATLAS_ENTRIES, canAccessMistIsland(), CHAPTER_BY_ID, CHAPTERS, countHeritageSeals(), HERITAGE_SEALS, MIST_SEALS_REQUIRED, MIST_SHRINE_SEAL (+10 more)

### Community 27 - "ChallengeModal.jsx"
Cohesion: 0.43
Nodes (7): getCardById(), ChallengeModal(), CustomNpcModal(), MatchStage(), ProofreadStage(), TimelineStage(), 2026-12-01 14:36 · T03 — Xây `NpcManager.jsx` sinh NPC từ Registry & hỗ trợ NPC tùy chỉnh

### Community 28 - "orchestrator.ps1"
Cohesion: 0.16
Nodes (15): Cleanup-OrphanPreview(), Clear-BatchFiles(), Finalize-Batch(), First-Line(), Get-NextBatch(), Get-WorkspaceStamp(), Mark-TasksDone(), Notify() (+7 more)

### Community 29 - "Archipelago.jsx"
Cohesion: 0.15
Nodes (31): beamBetween(), box(), colorPart(), DRUM_SOCKETS, finishParts(), makeBambooHill(), makeEastHeadland(), makeLandmarks() (+23 more)

### Community 30 - "useHarborProgress.js"
Cohesion: 0.22
Nodes (21): applyShopAction(), EMPTY_SHOP, sanitizeShop(), activitiesFrom(), addExpedition(), EMPTY_STATE, expeditionFrom(), GUEST (+13 more)

### Community 31 - "terrain.js"
Cohesion: 0.11
Nodes (34): 4. Mã nguồn sẵn có cần dùng lại, applyRamp(), ARCH_THICKNESS, BOAT_HULL_RADIUS, BOAT_MIN_DEPTH, BRIDGE_META, bridgeAt(), bridgeClearance() (+26 more)

### Community 32 - "neo4j"
Cohesion: 0.12
Nodes (15): NEO4J_AUTH, interval, retries, test, timeout, name, environment, healthcheck (+7 more)

### Community 33 - "T21 · Chat (logic + dịch vụ): nhắn riêng 1-1, kênh vùng đảo, giới hạn tốc độ, lọc từ, báo cáo"
Cohesion: 0.17
Nodes (11): 1. Hằng số (`online/config.js`), 2. Schema RTDB, 3. Logic thuần, 4. `online/transport/chatService.js`, 5. Ca kiểm thử (`frontend/tests/T21-*.test.mjs`), 6. Ràng buộc, 7. Câu hỏi chờ người dùng (không chặn — đã đặt mặc định), `online/logic/bannedWords.js` (+3 more)

### Community 34 - "BoatRace.jsx"
Cohesion: 0.18
Nodes (13): BOOST_FROM, BOOST_HALF_WIDTH, BOOST_TO, crossesRaceGate(), RACE_BOOST, RACE_GATES, RACE_HALF_WIDTH, RACE_MOORING (+5 more)

### Community 35 - "MinimapHud.jsx"
Cohesion: 0.33
Nodes (8): buildBaseMapCanvas(), LABEL_OFFSETS, mapCoordinate(), MinimapHud(), drawBackdrop(), MIST_BARRIER, REGIONS, WORLD_HALF

### Community 36 - "T22 · Phòng khám phá & đồng bộ vị trí (logic + dịch vụ)"
Cohesion: 0.17
Nodes (11): 1. Hằng số (`online/config.js`), 2. Schema RTDB, 3. Logic thuần, 4. `online/transport/roomService.js`, 5. Ca kiểm thử (`frontend/tests/T22-*.test.mjs`), 6. Ràng buộc, `online/logic/hostElection.js`, `online/logic/interpolation.js` (+3 more)

### Community 37 - "fishing.js"
Cohesion: 0.18
Nodes (13): FISH, FISHING_DURATION, FISHING_LOOT_BY_ID, fishingNeedle(), LOOT, MEMORY_BOTTLE, POTTERY, TOTAL_WEIGHT (+5 more)

### Community 38 - "puzzleActivity.js"
Cohesion: 0.14
Nodes (20): DRUM_PLAZA, activatePuzzle(), advancePuzzles(), beacon, distanceTo(), DRUM_NOTES, expeditionSurface(), failDrum() (+12 more)

### Community 39 - "cardCatalog.js"
Cohesion: 0.22
Nodes (10): 3. Hiệu năng tải trang, CARD_BY_ID, CARD_CATALOG, DECK_CARD_BY_ID, getCardImage(), getDeckCard(), DECK_CARDS, NPC_ANCHORS (+2 more)

### Community 40 - "verify-t02-registry.mjs"
Cohesion: 0.17
Nodes (11): cabins, HALF_LENGTH, riverRocks, trees, storySites, EXPECTED_ANCHOR_IDS, merged, publicNpcs (+3 more)

### Community 41 - "orchestrator-legacy.ps1"
Cohesion: 0.20
Nodes (8): Clean-StaleArtifacts(), Cleanup-OrphanPreview(), Notify(), Remove-TempFile(), Resolve-ClaudeCmd(), Resolve-CoderCmd(), Resolve-CodexCmd(), Run-Agent()

### Community 42 - "T29 · Hiện diện online/offline/đang chơi nhiều tab + công tắc online"
Cohesion: 0.07
Nodes (25): 1. Hằng số (`online/config.js`), 2. Schema RTDB, 3. Logic thuần `online/logic/teams.js`, 4. `online/transport/teamService.js`, 5. Hook & UI, 6. Ca kiểm thử (`frontend/tests/T23-*.test.mjs`), 7. Ràng buộc, T23 · Lập đội: tạo/mời/nhận/rời, đội trưởng chuyển giao, tối đa 4 người, bảng Đội trong game (+17 more)

### Community 43 - "NpcManager.jsx"
Cohesion: 0.23
Nodes (11): appendColoredPart(), buildNpcGeometries(), _euler, finalizeParts(), _mat, NpcManager(), _pos, _quat (+3 more)

### Community 44 - "T32 · Hiển thị người chơi khác trong cảnh 3D (InstancedMesh, nhãn tên, bong bóng chat) + `?debug&bots=N`"
Cohesion: 0.20
Nodes (9): 1. Ngân sách & hiệu năng (bắt buộc), 2. Logic thuần `online/logic/bots.js`, 3. Hook `online/hooks/useRoom.js`, 4. `game/actors/RemotePlayers.jsx`, 5. `game/ui/RemoteLabels.jsx` (DOM, ngoài Canvas), 6. Nối `GameRoute.jsx`, 7. Ca kiểm thử, 8. Ràng buộc (+1 more)

### Community 45 - "Vietverse · Kỹ năng Game 3D"
Cohesion: 0.29
Nodes (6): 1. Vòng lặp cập nhật (`useFrame`), 2. Bộ nhớ & vòng đời, 3. Ngân sách hiển thị, 5. Thẩm mỹ, 6. Tự kiểm trước khi bàn giao, Vietverse · Kỹ năng Game 3D

### Community 46 - "T33 · Chat đội + chấm đồng đội trên minimap + vào chung phòng với đồng đội"
Cohesion: 0.20
Nodes (9): 1. Schema bổ sung, 2. Thay đổi service, 3. Logic thuần (`online/logic/teams.js` thêm), 4. Nối, 5. Ca kiểm thử (`frontend/tests/T33-*.test.mjs`), 6. Ràng buộc, `chatService` (T21), T33 · Chat đội + chấm đồng đội trên minimap + vào chung phòng với đồng đội (+1 more)

### Community 47 - "TreasureMapModal.jsx"
Cohesion: 0.20
Nodes (14): HERITAGE_CHESTS, MAP_FRAGMENTS, MAP_PICKUPS, TREASURE_BY_ID, TREASURES, paintMap(), paperPieces, projectX() (+6 more)

### Community 48 - "AGENTS.md — Quy Ước Làm Việc Cho AI Agent (Vietverse · Bến Vạn Sắc)"
Cohesion: 0.20
Nodes (9): 0. Phân Vai Agent, 1. Lệnh Chạy & Kiểm Thử Chuẩn, 2. Cấu Trúc Thư Mục `frontend/src/game/`, 3. Quy Tắc Bắt Buộc Cho Mọi Lần Chạy Agent, AGENTS.md — Quy Ước Làm Việc Cho AI Agent (Vietverse · Bến Vạn Sắc), Kiểm thử, Quy tắc định tuyến model Antigravity (Model Routing), Đường dẫn kiểm thử nhanh trên trình duyệt (+1 more)

### Community 49 - "profileService.js"
Cohesion: 0.19
Nodes (14): 6. Ca kiểm thử (QA viết `frontend/tests/T19-*.test.mjs`), NAME_MAX, NAME_MIN, PROFILE_SEARCH_LIMIT, generateFriendCode(), isValidFriendCode(), normalizeFriendCode(), publicAvatar() (+6 more)

### Community 50 - "config.js"
Cohesion: 0.08
Nodes (30): LABEL_SLOTS, REASON_LABELS, DM_RETENTION_MS, FRIEND_CODE_ALPHABET, FRIEND_CODE_LENGTH, FRIEND_CODE_PREFIX, INTERP_DELAY_MS, INTERP_MAX_EXTRAP_MS (+22 more)

### Community 51 - "QA / Tester · Vietverse Bến Vạn Sắc"
Cohesion: 0.33
Nodes (5): Công cụ kiểm thử (không cài thư viện mới), Giới hạn chung, MODE: VERIFY (sau khi Builder bàn giao HANDOFF.md), MODE: WRITE-TESTS (trước khi Builder code), QA / Tester · Vietverse Bến Vạn Sắc

### Community 52 - "Reviewer / Auditor · Vietverse Bến Vạn Sắc"
Cohesion: 0.33
Nodes (5): Danh mục kiểm tra, Mức độ, Phạm vi rà, Reviewer / Auditor · Vietverse Bến Vạn Sắc, Đầu ra (in ra màn hình, không ghi file)

### Community 53 - "LOG — Nhật Ký Tiến Độ Mở Rộng Quần Đảo Bến Vạn Sắc (V2)"
Cohesion: 0.10
Nodes (21): DEBUG_TELEPORT_BY_ID, DEBUG_TELEPORT_SPOTS, DebugOverlay(), DRAW_CALL_BUDGET, formatTriangles(), styles, TELEPORT_SPOTS_V2, 2026-12-01 12:16 · T01 — Chế độ `?debug` & dịch chuyển nhanh `?debug&tp=` (+13 more)

### Community 54 - "presence.js"
Cohesion: 0.24
Nodes (10): Bảng thay thế, 5. UI `components/online/FriendsPanel.jsx` + `components/online/online.css`, hasOfflineParam(), LABELS, onlineGate(), PRESENCE, presenceLabel(), summarizePresence() (+2 more)

### Community 55 - "architect.md"
Cohesion: 0.33
Nodes (5): Giới hạn, Kết thúc, Nguồn thiết kế, Tiết kiệm token: tra graph trước, Việc của bạn

### Community 56 - "builder.md"
Cohesion: 0.33
Nodes (5): Kết thúc lô: ghi đè `HANDOFF.md`, Quy tắc, Tiết kiệm token: tra graph trước, Tự kiểm, Đầu vào

### Community 57 - "agy.md"
Cohesion: 0.40
Nodes (4): BƯỚC A — Kiểm tra tổng quan toàn bộ Phần trong `BATCH_PLAN.md`, BƯỚC B — Build & Playtest thực tế cả Phần, BƯỚC C — Chốt sổ cả Phần, Push Git & Deploy (chỉ chạy khi Bước A & B PASS), NẾU FAIL (sau tối đa 2 lần tự sửa vẫn lỗi)

### Community 62 - "chatService.js"
Cohesion: 0.10
Nodes (29): CHAT_MAX_LEN, CHAT_MIN_INTERVAL_MS, CHAT_PER_MINUTE, REGION_IDS, REGION_RETENTION_MS, BANNED_ASCII, BANNED_EXACT, filterChatText() (+21 more)

### Community 63 - "GlbTravelers.jsx"
Cohesion: 0.17
Nodes (23): defaultLook, Explorer(), ImportedActor(), LittleDragon(), ModelBoundary, AccessoryMesh(), DragonNeckwear(), DragonScarfTail() (+15 more)

### Community 64 - "T31 · Giao diện chat trong `/game3d` (kênh Vùng / Bạn bè, báo cáo, chặn)"
Cohesion: 0.25
Nodes (7): 1. Hành vi, 2. Logic thuần `online/logic/chatView.js`, 3. Hook `online/hooks/useChat.js`, 4. UI `components/online/ChatPanel.jsx`, 5. Ca kiểm thử (`frontend/tests/T31-*.test.mjs`), 6. Ràng buộc, T31 · Giao diện chat trong `/game3d` (kênh Vùng / Bạn bè, báo cáo, chặn)

### Community 65 - "npcRegistry.js"
Cohesion: 0.21
Nodes (12): NPC_ANCHOR_BY_ID, DEFAULT_APPEARANCE, DEFAULT_NPC_BY_ID, DEFAULT_NPCS, fetchHarborNpcs(), mergeNpcRecords(), normalizeDialogue(), normalizeNpcRecord() (+4 more)

### Community 66 - "bridgeDeckHeight"
Cohesion: 0.38
Nodes (7): makeBridges(), beam(), point(), bridgeDeckHeight(), clearLine(), routeTo(), pick()

### Community 67 - "Brief · Online T19–T27 theo phương án 0 đồng (người dùng chốt 2026-12-02)"
Cohesion: 0.33
Nodes (5): Brief · Online T19–T27 theo phương án 0 đồng (người dùng chốt 2026-12-02), Ràng buộc cứng, Thay thế cho các phần cần máy chủ, Việc của Architect, Yêu cầu kiến trúc

### Community 70 - "P7-online-regression.test.mjs"
Cohesion: 0.08
Nodes (28): __dirname, SRC_DIR, __dirname, loadConfig(), loadFriendsLogic(), loadMemoryStore(), loadTransport(), REPO_ROOT (+20 more)

### Community 71 - "FriendsPanel.jsx"
Cohesion: 0.19
Nodes (14): 6. Ca kiểm thử (`frontend/tests/T20-*.test.mjs`), ACTION_LABEL, ERROR_TEXT, errorText(), FriendsPanel(), ProfileFriendsSection(), StatusDot(), TABS (+6 more)

### Community 72 - "ProfilePage.jsx"
Cohesion: 0.17
Nodes (16): Wardrobe(), auth, googleProvider, rtdb, coats, guestLookKey, hats, normalizeLook() (+8 more)

### Community 73 - "three"
Cohesion: 0.13
Nodes (12): clueWords, guides, keepers, legacy, stops, trails, workshop(), dragon() (+4 more)

### Community 74 - "react-router-dom"
Cohesion: 0.14
Nodes (20): AmbientParticles(), ChatWidget(), HeritageCurtain(), NAV_ITEMS, Navbar(), ScrollProgressBar(), ChatPage(), ADVISORS (+12 more)

### Community 75 - "memoryStore.js"
Cohesion: 0.13
Nodes (19): 7. Ca kiểm thử (`frontend/tests/T25-*.test.mjs`), applyQuery(), compareKeys(), compareValues(), createMemoryBackend(), isObj(), isSv(), normalize() (+11 more)

### Community 76 - "storySites.js"
Cohesion: 0.27
Nodes (8): getNpcAnchor(), Mark(), MemoryInk(), rubbings, rubbingTexture(), PRESS_POSITION_V2, siteAnchors, STORY_SITES_V2

### Community 77 - "useOnline"
Cohesion: 0.12
Nodes (21): ONLINE_ENABLED_KEY, lookSignature(), OFF, readStored(), useOnline(), hooks, registerOnlineShutdown(), shutdownOnline() (+13 more)

### Community 78 - "ChatPanel.jsx"
Cohesion: 0.20
Nodes (17): ChatPanel(), errorText(), hhmm(), isTypingTarget(), pad2(), REASON_LABELS, SenderMenu(), EMPTY (+9 more)

### Community 79 - "index.js"
Cohesion: 0.17
Nodes (11): SPAWN_V2, DEFAULT_ONLINE_CONFIG, ONLINE_ROOT, paths, createFirebaseOnline(), createOnline(), pickRemoteConfig(), createPresenceService() (+3 more)

### Community 80 - "roomService.js"
Cohesion: 0.24
Nodes (15): PLAYER_STALE_MS, ROOM_PREFIX, ROOM_SEATS_MAX, electHost(), createPoseSender(), freeSeat(), isLive(), liveCount() (+7 more)

### Community 81 - "Vietverse · Kỹ năng Web"
Cohesion: 0.33
Nodes (5): 1. Đồng bộ dữ liệu (Firebase Auth + RTDB/Firestore), 2. SEO & truy cập, 4. Thẩm mỹ & cấu trúc, 5. Tự kiểm trước khi bàn giao, Vietverse · Kỹ năng Web

### Community 82 - "ONLINE_DESIGN.md"
Cohesion: 0.12
Nodes (15): Chat, thử thách đội và kết quả, Chi phí và giới hạn, Dữ liệu, danh tính và quyền truy cập, Hiện trạng và điểm tích hợp, Lớp giao tiếp thay được, Phòng, vị trí và đồ họa, Phương án 0 đồng (đã duyệt 02/12/2026), Ràng buộc (+7 more)

### Community 83 - "T35 · Minigame Ghép Thẻ đối kháng 2 người — **ĐANG CHỜ NGƯỜI DÙNG CHỐT LUẬT** (`[~]`)"
Cohesion: 0.22
Nodes (8): 1. Luật đề xuất "Lật cặp", 2. Logic thuần — `online/logic/cardDuel.js`, 3. Schema RTDB & rules, 4. Service & UI, 5. Ca kiểm thử (`frontend/tests/T35-*.test.mjs`), 6. Ràng buộc, 7. Câu hỏi chờ người dùng (CHẶN task — trả lời xong Architect mở `[ ]`), T35 · Minigame Ghép Thẻ đối kháng 2 người — **ĐANG CHỜ NGƯỜI DÙNG CHỐT LUẬT** (`[~]`)

### Community 84 - "bots.js"
Cohesion: 0.23
Nodes (14): roomNow(), useRoom(), BOT_COLORS, botPose(), clampCount(), createBots(), createRng(), MAX_BOTS (+6 more)

### Community 85 - "T26 · Minigame Đua Thuyền Hoa Đăng nhiều người (10 cổng, 45 s, tốc độ công bằng)"
Cohesion: 0.29
Nodes (6): 1. Logic thuần — `online/logic/raceMatch.js`, 2. Dữ liệu & rules, 5. Ca kiểm thử (`frontend/tests/T26-*.test.mjs`), 6. Ràng buộc, 7. Câu hỏi chờ người dùng (không chặn — đã đặt mặc định), T26 · Minigame Đua Thuyền Hoa Đăng nhiều người (10 cổng, 45 s, tốc độ công bằng)

### Community 86 - "nameKey"
Cohesion: 0.20
Nodes (10): 1. Kiểm tĩnh rules — `scripts/check-rules.mjs` (tạo mới), 1. Hằng số & logic thuần — `online/logic/quiz.js`, 2. Schema RTDB, 3. `online/transport/matchService.js` (thêm), 4. UI — `frontend/src/components/online/QuizGame.jsx`, 5. Ca kiểm thử (`frontend/tests/T34-*.test.mjs`), 6. Ràng buộc, 7. Câu hỏi chờ người dùng (không chặn) (+2 more)

### Community 87 - "firebase.js"
Cohesion: 0.24
Nodes (8): escapeHtml(), formatMessage(), SUGGESTIONS, AI_BACKEND_URL, AI_CHAT_ENDPOINT, app, db, firebaseConfig

### Community 88 - "playtest-expedition.mjs"
Cohesion: 0.31
Nodes (9): choose(), click(), evaluate(), replies, send(), socket, tab, tabs (+1 more)

### Community 89 - "T27 · Hoàn thiện & an toàn online: rà rules toàn bộ nhánh `online/`, kiểm tĩnh rules, bảng kiểm thử 3 tài khoản, đo hiệu năng 8 người"
Cohesion: 0.22
Nodes (8): 2. Rà & sửa `database.rules.json`, 3. `firebase.json`, 4. `docs/ONLINE_TEST_CHECKLIST.md` (tạo mới) — bảng kiểm thử 3 tài khoản, 5. Playtest — `scripts/playtest-harbor.mjs`, 6. Ca kiểm thử (`frontend/tests/T27-*.test.mjs`), 7. Ràng buộc, 8. Câu hỏi chờ người dùng (không chặn task — ảnh hưởng việc deploy), T27 · Hoàn thiện & an toàn online: rà rules toàn bộ nhánh `online/`, kiểm tĩnh rules, bảng kiểm thử 3 tài khoản, đo hiệu năng 8 người

### Community 90 - "friends.js"
Cohesion: 0.44
Nodes (7): friendAction(), has(), MAX_PENDING_SENT, pickLegacyFriends(), STATUS_RANK, asMap(), createFriendsService()

### Community 91 - "three"
Cohesion: 0.29
Nodes (6): buildGeometries(), LACQUER_COLORS, MAX_REMOTE, RemotePlayers(), WATER_LEVEL, three

### Community 92 - "ExplorePage.jsx"
Cohesion: 0.43
Nodes (7): CardThumb(), ExplorePage(), fmtNumber(), ImageSlot(), PROVINCE_LIST, useAnimatedStat(), VV

### Community 93 - "T20 · Kết bạn: tìm theo tên/mã, lời mời, danh bạ + trạng thái, chặn, chuyển bạn cũ"
Cohesion: 0.29
Nodes (6): 1. Schema RTDB, 2. Logic thuần `online/logic/friends.js`, 3. `online/transport/friendsService.js`, 4. Hook `online/hooks/useFriends.js`, 7. Ràng buộc, T20 · Kết bạn: tìm theo tên/mã, lời mời, danh bạ + trạng thái, chặn, chuyển bạn cũ

### Community 94 - "@react-three/fiber"
Cohesion: 0.50
Nodes (3): profiles, useHarborQuality(), @react-three/fiber

## Knowledge Gaps
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `GameRoute.jsx`, `package.json`, `Adventure.jsx`, `LivingWorld.jsx`, `Voyage.jsx`, `surface`, `soundscape`, `chapters.js`, `ChallengeModal.jsx`, `Archipelago.jsx`, `useHarborProgress.js`, `terrain.js`, `BoatRace.jsx`, `MinimapHud.jsx`, `fishing.js`, `puzzleActivity.js`, `NpcManager.jsx`, `TreasureMapModal.jsx`, `config.js`, `LOG — Nhật Ký Tiến Độ Mở Rộng Quần Đảo Bến Vạn Sắc (V2)`, `GlbTravelers.jsx`, `FriendsPanel.jsx`, `ProfilePage.jsx`, `react-router-dom`, `storySites.js`, `useOnline`, `ChatPanel.jsx`, `bots.js`, `firebase.js`, `three`, `ExplorePage.jsx`, `@react-three/fiber`?**
  _High betweenness centrality (0.131) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `terrainHeight()` (e.g. with `4. Mã nguồn sẵn có cần dùng lại` and `2026-12-01 15:00 · T04 — Bộ máy địa hình đảo 5 vùng `terrain.js` & cầu nối `ground.js``) actually correct?**
  _`terrainHeight()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Should `ground.js` be split into smaller, more focused modules?**
  _Cohesion score 0.12333333333333334 - nodes in this community are weakly interconnected._
- **Why does `createOnline()` connect `index.js` to `T21 · Chat (logic + dịch vụ): nhắn riêng 1-1, kênh vùng đảo, giới hạn tốc độ, lọc từ, báo cáo`, `T19 · Lớp giao tiếp online (store + transport) và hồ sơ công khai + mã bạn`, `T22 · Phòng khám phá & đồng bộ vị trí (logic + dịch vụ)`, `P7-online-regression.test.mjs`, `T29 · Hiện diện online/offline/đang chơi nhiều tab + công tắc online`, `roomService.js`, `profileService.js`, `T25 · Khung minigame: sảnh, vào trận (≤ 8 ghế), sẵn sàng, đếm ngược, kết quả, bảng xếp hạng, chủ trận chuyển giao`, `friends.js`, `T20 · Kết bạn: tìm theo tên/mã, lời mời, danh bạ + trạng thái, chặn, chuyển bạn cũ`, `chatService.js`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `Voyage()` (e.g. with `3. Nối vào cảnh — `Voyage.jsx`, `BoatRace.jsx`` and `4. UI — `frontend/src/components/online/RaceMatchHud.jsx``) actually correct?**
  _`Voyage()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `GameRoute.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10606060606060606 - nodes in this community are weakly interconnected._
- **Why does `terrainHeight()` connect `terrain.js` to `ground.js`, `bridgeDeckHeight`, `MinimapHud.jsx`, `puzzleActivity.js`, `TreasureMapModal.jsx`, `LivingWorld.jsx`, `Voyage.jsx`, `surface`, `LOG — Nhật Ký Tiến Độ Mở Rộng Quần Đảo Bến Vạn Sắc (V2)`, `verify-t04-terrain.mjs`, `soundscape`, `Archipelago.jsx`?**
  _High betweenness centrality (0.045) - this node is a cross-community bridge._