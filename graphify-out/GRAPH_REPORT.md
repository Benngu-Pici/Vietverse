# Graph Report - Vietverse - demo  (2026-12-03)

## Corpus Check
- 227 files · ~378,308 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 26 file(s) not represented in the graph (top: .glb 10, (none) 5, .mind 4)

## Summary
- 1760 nodes · 3977 edges · 97 communities (88 shown, 9 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 172 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7351fe82`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- npcRegistry.js
- react
- Archipelago.jsx
- ground.js
- T19 · Lớp giao tiếp online (store + transport) và hồ sơ công khai + mã bạn
- test_ai.py
- T23-teams.test.mjs
- coop.js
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
- GlbTravelers.jsx
- Voyage.jsx
- surface
- T25 · Khung minigame: sảnh, vào trận (≤ 8 ghế), sẵn sàng, đếm ngược, kết quả, bảng xếp hạng, chủ trận chuyển giao
- getDeckCard
- soundscape
- GameRoute.jsx
- NpcManager.jsx
- orchestrator.ps1
- LivingWorld.jsx
- useHarborProgress.js
- terrain.js
- neo4j
- T21 · Chat (logic + dịch vụ): nhắn riêng 1-1, kênh vùng đảo, giới hạn tốc độ, lọc từ, báo cáo
- chapters.js
- T25-match-framework.test.mjs
- T22 · Phòng khám phá & đồng bộ vị trí (logic + dịch vụ)
- fishing.js
- puzzleActivity.js
- cardCatalog.js
- T29 · Hiện diện online/offline/đang chơi nhiều tab + công tắc online
- orchestrator-legacy.ps1
- P9-online-regression.test.mjs
- TeamPanel.jsx
- T32 · Hiển thị người chơi khác trong cảnh 3D (InstancedMesh, nhãn tên, bong bóng chat) + `?debug&bots=N`
- Vietverse · Kỹ năng Game 3D
- T33 · Chat đội + chấm đồng đội trên minimap + vào chung phòng với đồng đội
- TreasureMapModal.jsx
- AGENTS.md — Quy Ước Làm Việc Cho AI Agent (Vietverse · Bến Vạn Sắc)
- profileService.js
- config.js
- QA / Tester · Vietverse Bến Vạn Sắc
- Reviewer / Auditor · Vietverse Bến Vạn Sắc
- teams.js
- friendCode.js
- architect.md
- builder.md
- agy.md
- CLAUDE.md
- T34 · Minigame mẫu: Đố Vui Thẻ Bài thời gian thực (8 câu sinh từ `DECK_CARDS`)
- ONLINE_DESIGN.md
- T31 · Giao diện chat trong `/game3d` (kênh Vùng / Bạn bè, báo cáo, chặn)
- matchMachine.js
- Brief · Online T19–T27 theo phương án 0 đồng (người dùng chốt 2026-12-02)
- P8-online-regression.test.mjs
- verify-t02-registry.mjs
- content.js
- P10-online-regression.test.mjs
- shopItems.js
- useOnline
- HomePage.jsx
- roomService.js
- getCardImage
- build-deck.mjs
- T35 · Minigame Ghép Thẻ đối kháng 2 người — **ĐANG CHỜ NGƯỜI DÙNG CHỐT LUẬT** (`[~]`)
- bots.js
- T26 · Minigame Đua Thuyền Hoa Đăng nhiều người (10 cổng, 45 s, tốc độ công bằng)
- config.js
- playtest-expedition.mjs
- getCardById
- T27 · Hoàn thiện & an toàn online: rà rules toàn bộ nhánh `online/`, kiểm tĩnh rules, bảng kiểm thử 3 tài khoản, đo hiệu năng 8 người
- FriendsPanel.jsx
- T24 · Hai thử thách hợp tác: Thắp 3 Trụ Đèn Đá cùng lúc (3 người) và Rương Đồng Tâm (2 người)
- LOG — Nhật Ký Tiến Độ Mở Rộng Quần Đảo Bến Vạn Sắc (V2)
- ProfilePage.jsx
- Phương án 0 đồng (đã duyệt 02/12/2026)
- Adventure.jsx
- NpcManager.jsx
- ExplorePage.jsx
- vvLearn.js
- RemotePlayers.jsx
- MinimapHud

## God Nodes (most connected - your core abstractions)
1. `react` - 73 edges
2. `Voyage()` - 53 edges
3. `GameRoute()` - 53 edges
4. `terrainHeight()` - 45 edges
5. `surface()` - 32 edges
6. `createOnline()` - 29 edges
7. `colorPart()` - 26 edges
8. `finishParts()` - 25 edges
9. `three` - 21 edges
10. `react-router-dom` - 21 edges

## Surprising Connections (you probably didn't know these)
- `Pha 9 · Online · Lập Đội & Thử Thách Hợp Tác` --references--> `teammateDots()`  [INFERRED]
  TASKS.md → frontend/src/online/logic/teams.js
- `2026-12-01 15:54 · T07 — Minimap giấy dó mực tàu (`MinimapHud.jsx`)` --references--> `terrainHeight()`  [INFERRED]
  LOG.md → frontend/src/game/world/terrain.js
- `Pha 2 · Địa Hình Thế Giới Mở V2 (`140m × 140m`), Cầu Vòm Cao & Minimap` --references--> `terrainHeight()`  [INFERRED]
  TASKS.md → frontend/src/game/world/terrain.js
- `Ước tính băng thông (hạn Spark 10 GB tải xuống/tháng, 100 kết nối đồng thời)` --references--> `useHarborProgress()`  [INFERRED]
  docs/ONLINE_DESIGN.md → frontend/src/game/progress/useHarborProgress.js
- `4. Thưởng vào ví hiện có — `useHarborProgress.js`` --references--> `useHarborProgress()`  [INFERRED]
  docs/specs/T24.md → frontend/src/game/progress/useHarborProgress.js

## Import Cycles
- None detected.

## Communities (97 total, 9 thin omitted)

### Community 0 - "npcRegistry.js"
Cohesion: 0.16
Nodes (15): DEFAULT_APPEARANCE, DEFAULT_NPC_BY_ID, DEFAULT_NPCS, fetchHarborNpcs(), getDefaultNpcs(), mergeNpcRecords(), normalizeDialogue(), normalizeNpcRecord() (+7 more)

### Community 1 - "react"
Cohesion: 0.21
Nodes (16): App(), GameRoute, PreserveQueryRedirect(), LegacyModuleHost(), RouteTransition(), AdminArPage(), AdminDashboardPage(), AdminExplorePage() (+8 more)

### Community 2 - "Archipelago.jsx"
Cohesion: 0.14
Nodes (35): beamBetween(), box(), colorPart(), DRUM_SOCKETS, finishParts(), makeBambooHill(), makeBridges(), beam() (+27 more)

### Community 3 - "ground.js"
Cohesion: 0.12
Nodes (23): bankHeight(), bankRings, BRIDGE_END, bridgePosts, CAMERA_ANGLE, canRow(), clearLine(), deckHeight() (+15 more)

### Community 4 - "T19 · Lớp giao tiếp online (store + transport) và hồ sơ công khai + mã bạn"
Cohesion: 0.11
Nodes (18): 1. Kiến trúc chung, 2. Interface `OnlineStore` (cả firebaseStore và memoryStore cài đúng), 3. Quy ước dữ liệu & rules, 4. Quy ước kiểm thử (QA), 5.1 `online/config.js`, 5.2 `online/logic/friendCode.js`, 5.3 `online/logic/names.js`, 5.4 Schema RTDB (+10 more)

### Community 5 - "test_ai.py"
Cohesion: 0.12
Nodes (12): chat(), health(), index(), is_rate_limited(), serve_file_or_page(), ask(), find_col(), looks_corrupted() (+4 more)

### Community 6 - "T23-teams.test.mjs"
Cohesion: 0.17
Nodes (12): summarizePresence(), createFirebaseOnline(), pickRemoteConfig(), createPresenceService(), __dirname, loadConfig(), loadMemoryStore(), loadTeamsLogic() (+4 more)

### Community 7 - "coop.js"
Cohesion: 0.11
Nodes (27): useCoopChallenges(), CHEST_Y, CoopSites(), makeChest(), mergeParts(), RING_IDLE, RING_LIT, tintedPart() (+19 more)

### Community 8 - "build_travelers.py"
Cohesion: 0.17
Nodes (15): ao_dai(), bands(), build(), build_female(), build_studio(), figure(), hair_cap(), joint() (+7 more)

### Community 9 - "playtest-harbor.mjs"
Cohesion: 0.10
Nodes (39): DEBUG_TELEPORT_BY_ID, DEBUG_TELEPORT_SPOTS, DebugOverlay(), DRAW_CALL_BUDGET, formatTriangles(), styles, TELEPORT_SPOTS_V2, 2026-12-01 12:16 · T01 — Chế độ `?debug` & dịch chuyển nhanh `?debug&tp=` (+31 more)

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

### Community 20 - "GlbTravelers.jsx"
Cohesion: 0.08
Nodes (42): dependencies, firebase@^10.14.1, react@^18.3.1, react-dom@^18.3.1, react-router-dom@^6.28.0, @react-three/drei@9.122.0, @react-three/fiber@8.18.0, three@0.170.0 (+34 more)

### Community 21 - "Voyage.jsx"
Cohesion: 0.06
Nodes (51): 3. Nối vào cảnh — `Voyage.jsx`, `BoatRace.jsx`, BOOST_FROM, BOOST_HALF_WIDTH, BOOST_TO, crossesRaceGate(), RACE_BOOST, RACE_GATES, RACE_HALF_WIDTH (+43 more)

### Community 22 - "surface"
Cohesion: 0.13
Nodes (23): createBannerTexture(), createSignTexture(), StoryKeepers(), VietverseBrandSignage(), WorldRestoration(), getNpcAnchor(), accessoryShop, cabins (+15 more)

### Community 23 - "T25 · Khung minigame: sảnh, vào trận (≤ 8 ghế), sẵn sàng, đếm ngược, kết quả, bảng xếp hạng, chủ trận chuyển giao"
Cohesion: 0.14
Nodes (13): 1. Hằng số — `online/logic/matchMachine.js`, 2. Schema RTDB, 3.1 Hàm trạng thái, 3.2 Plugin & việc của chủ trận, 3. Logic thuần — `online/logic/matchMachine.js`, 4. `online/transport/matchService.js`, 5. Hook `online/hooks/useMatch.js`, 6. UI — `frontend/src/components/online/MatchLobby.jsx` (+5 more)

### Community 24 - "getDeckCard"
Cohesion: 0.14
Nodes (12): 1. Đồng bộ dữ liệu (Firebase Auth + RTDB/Firestore), 2. SEO & truy cập, 3. Hiệu năng tải trang, 4. Thẩm mỹ & cấu trúc, 5. Tự kiểm trước khi bàn giao, Vietverse · Kỹ năng Web, 7 Mảnh Ấn → lá trong bộ mới (`DECK_CARDS`), Brief · T28 Thẻ bài phần 2 (chốt 2026-12-03, người dùng giao Claude quyết định) (+4 more)

### Community 25 - "soundscape"
Cohesion: 0.10
Nodes (24): makeAmbience(), makeEffectNoise(), NIGHT_LEVEL, REGION_MIX, soundscape(), noise(), notes(), tone() (+16 more)

### Community 26 - "GameRoute.jsx"
Cohesion: 0.09
Nodes (29): 4. UI — `frontend/src/components/online/RaceMatchHud.jsx`, countFishingHauls(), Joystick(), useHelm(), CanvasBoundary, ChatPanel, debugNow(), EmoteIcon() (+21 more)

### Community 27 - "NpcManager.jsx"
Cohesion: 0.05
Nodes (41): 1. Kiểm chứng 4 lỗi chặn vòng 1, 1. Kết quả từng lệnh kiểm thử, 1. Kết quả từng lệnh kiểm thử, 2026-12-03 08:21 (UTC+7) - T23..T24 - Pha 9 · Online · Lập Đội & Thử Thách Hợp Tác (autopilot 4 agent), 2026-12-03 10:10 (UTC+7) - T28 - Pha 6 · Âm Thanh V2 & Bộ Thẻ Bài 120 Lá (autopilot 4 agent), 2.1 Draw calls, tam giác, FPS, chuyển động bot & kiểm tra `.harbor-room-debug` ở 5 vùng (`T32`), 2.1 Dung lượng chunk trang chủ (`frontend/dist/assets/`), 2.2 Vòng đời WebGL / Audio & bộ nhớ GPU (`T32` Ca 9) (+33 more)

### Community 28 - "orchestrator.ps1"
Cohesion: 0.16
Nodes (15): Cleanup-OrphanPreview(), Clear-BatchFiles(), Finalize-Batch(), First-Line(), Get-NextBatch(), Get-WorkspaceStamp(), Mark-TasksDone(), Notify() (+7 more)

### Community 29 - "LivingWorld.jsx"
Cohesion: 0.17
Nodes (23): AtmosphereParticles(), BambooGrove(), COLOR, DUMMY, EffectParticles(), FESTIVAL_COLORS, FestivalLights(), FloatingSampan() (+15 more)

### Community 30 - "useHarborProgress.js"
Cohesion: 0.24
Nodes (20): sanitizeShop(), activitiesFrom(), addExpedition(), applyOnlineReward(), EMPTY_STATE, expeditionFrom(), GUEST, mergeProgress() (+12 more)

### Community 31 - "terrain.js"
Cohesion: 0.05
Nodes (71): 4. Mã nguồn sẵn có cần dùng lại, LABEL_OFFSETS, PlacedSeals(), SwayingReeds(), applyRamp(), ARCH_THICKNESS, BOAT_HEADROOM, BOAT_HULL_RADIUS (+63 more)

### Community 32 - "neo4j"
Cohesion: 0.12
Nodes (15): NEO4J_AUTH, interval, retries, test, timeout, name, environment, healthcheck (+7 more)

### Community 33 - "T21 · Chat (logic + dịch vụ): nhắn riêng 1-1, kênh vùng đảo, giới hạn tốc độ, lọc từ, báo cáo"
Cohesion: 0.17
Nodes (11): 1. Hằng số (`online/config.js`), 2. Schema RTDB, 3. Logic thuần, 4. `online/transport/chatService.js`, 5. Ca kiểm thử (`frontend/tests/T21-*.test.mjs`), 6. Ràng buộc, 7. Câu hỏi chờ người dùng (không chặn — đã đặt mặc định), `online/logic/bannedWords.js` (+3 more)

### Community 34 - "chapters.js"
Cohesion: 0.16
Nodes (21): ATLAS_ENTRIES, canAccessMistIsland(), CHAPTER_BY_ID, CHAPTERS, countHeritageSeals(), HERITAGE_SEALS, MIST_SEALS_REQUIRED, MIST_SHRINE_SEAL (+13 more)

### Community 35 - "T25-match-framework.test.mjs"
Cohesion: 0.14
Nodes (5): __dirname, loadMatchMachine(), loadMatchService(), REPO_ROOT, SRC_DIR

### Community 36 - "T22 · Phòng khám phá & đồng bộ vị trí (logic + dịch vụ)"
Cohesion: 0.17
Nodes (11): 1. Hằng số (`online/config.js`), 2. Schema RTDB, 3. Logic thuần, 4. `online/transport/roomService.js`, 5. Ca kiểm thử (`frontend/tests/T22-*.test.mjs`), 6. Ràng buộc, `online/logic/hostElection.js`, `online/logic/interpolation.js` (+3 more)

### Community 37 - "fishing.js"
Cohesion: 0.24
Nodes (11): FISH, FISHING_DURATION, FISHING_LOOT_BY_ID, fishingCatch(), fishingNeedle(), LOOT, MEMORY_BOTTLE, POTTERY (+3 more)

### Community 38 - "puzzleActivity.js"
Cohesion: 0.13
Nodes (21): DRUM_PLAZA, activatePuzzle(), advancePuzzles(), beacon, createPuzzleActivity(), distanceTo(), DRUM_NOTES, expeditionSurface() (+13 more)

### Community 39 - "cardCatalog.js"
Cohesion: 0.10
Nodes (18): 2.3 `chapters.js`, CARD_BY_ID, DECK_CARD_BY_ID, DECK_CARDS, DECK_IMAGE_DIR, DECK_THUMB_DIR, getSealCard(), SEAL_CARD_BY_LEGACY_ID (+10 more)

### Community 40 - "T29 · Hiện diện online/offline/đang chơi nhiều tab + công tắc online"
Cohesion: 0.10
Nodes (17): 1. Hằng số (`online/config.js`), 2. Schema RTDB, 3. Logic thuần `online/logic/teams.js`, 4. `online/transport/teamService.js`, 5. Hook & UI, 6. Ca kiểm thử (`frontend/tests/T23-*.test.mjs`), 7. Ràng buộc, T23 · Lập đội: tạo/mời/nhận/rời, đội trưởng chuyển giao, tối đa 4 người, bảng Đội trong game (+9 more)

### Community 41 - "orchestrator-legacy.ps1"
Cohesion: 0.20
Nodes (8): Clean-StaleArtifacts(), Cleanup-OrphanPreview(), Notify(), Remove-TempFile(), Resolve-ClaudeCmd(), Resolve-CoderCmd(), Resolve-CodexCmd(), Run-Agent()

### Community 42 - "P9-online-regression.test.mjs"
Cohesion: 0.11
Nodes (28): ChatPanel(), errorText(), hhmm(), isTypingTarget(), pad2(), REASON_LABELS, SenderMenu(), EMPTY (+20 more)

### Community 43 - "TeamPanel.jsx"
Cohesion: 0.29
Nodes (9): ERROR_TEXT, errorText(), LeaderHat(), remainText(), TeamPanel(), EMPTY, EMPTY_TEAM, useTeam() (+1 more)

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
Cohesion: 0.22
Nodes (13): HERITAGE_CHESTS, MAP_FRAGMENTS, MAP_PICKUPS, TREASURE_BY_ID, TREASURES, paintMap(), paperPieces, projectX() (+5 more)

### Community 48 - "AGENTS.md — Quy Ước Làm Việc Cho AI Agent (Vietverse · Bến Vạn Sắc)"
Cohesion: 0.20
Nodes (9): 0. Phân Vai Agent, 1. Lệnh Chạy & Kiểm Thử Chuẩn, 2. Cấu Trúc Thư Mục `frontend/src/game/`, 3. Quy Tắc Bắt Buộc Cho Mọi Lần Chạy Agent, AGENTS.md — Quy Ước Làm Việc Cho AI Agent (Vietverse · Bến Vạn Sắc), Kiểm thử, Quy tắc định tuyến model Antigravity (Model Routing), Đường dẫn kiểm thử nhanh trên trình duyệt (+1 more)

### Community 49 - "profileService.js"
Cohesion: 0.30
Nodes (10): NAME_MIN, PROFILE_SEARCH_LIMIT, generateFriendCode(), nameKey(), publicAvatar(), sanitizeDisplayName(), avatarSig(), createProfileService() (+2 more)

### Community 50 - "config.js"
Cohesion: 0.09
Nodes (24): INTERP_DELAY_MS, INTERP_MAX_EXTRAP_MS, INTERP_SNAP_DIST, POSE_KEEPALIVE_MS, POSE_MIN_MOVE, POSE_MIN_TURN, WORLD_LIMIT, lerpAngle() (+16 more)

### Community 51 - "QA / Tester · Vietverse Bến Vạn Sắc"
Cohesion: 0.33
Nodes (5): Công cụ kiểm thử (không cài thư viện mới), Giới hạn chung, MODE: VERIFY (sau khi Builder bàn giao HANDOFF.md), MODE: WRITE-TESTS (trước khi Builder code), QA / Tester · Vietverse Bến Vạn Sắc

### Community 52 - "Reviewer / Auditor · Vietverse Bến Vạn Sắc"
Cohesion: 0.33
Nodes (5): Danh mục kiểm tra, Mức độ, Phạm vi rà, Reviewer / Auditor · Vietverse Bến Vạn Sắc, Đầu ra (in ra màn hình, không ghi file)

### Community 53 - "teams.js"
Cohesion: 0.28
Nodes (12): TEAM_INVITE_TTL_MS, TEAM_MAX, asMap(), canInvite(), freeTeamSlot(), initialOf(), inviteValid(), nextLeader() (+4 more)

### Community 54 - "friendCode.js"
Cohesion: 0.13
Nodes (14): 1. Schema RTDB, 2. Logic thuần `online/logic/friends.js`, 3. `online/transport/friendsService.js`, 4. Hook `online/hooks/useFriends.js`, 5. UI `components/online/FriendsPanel.jsx` + `components/online/online.css`, 7. Ràng buộc, T20 · Kết bạn: tìm theo tên/mã, lời mời, danh bạ + trạng thái, chặn, chuyển bạn cũ, FRIEND_CODE_ALPHABET (+6 more)

### Community 55 - "architect.md"
Cohesion: 0.33
Nodes (5): Giới hạn, Kết thúc, Nguồn thiết kế, Tiết kiệm token: tra graph trước, Việc của bạn

### Community 56 - "builder.md"
Cohesion: 0.33
Nodes (5): Kết thúc lô: ghi đè `HANDOFF.md`, Quy tắc, Tiết kiệm token: tra graph trước, Tự kiểm, Đầu vào

### Community 57 - "agy.md"
Cohesion: 0.40
Nodes (4): BƯỚC A — Kiểm tra tổng quan toàn bộ Phần trong `BATCH_PLAN.md`, BƯỚC B — Build & Playtest thực tế cả Phần, BƯỚC C — Chốt sổ cả Phần, Push Git & Deploy (chỉ chạy khi Bước A & B PASS), NẾU FAIL (sau tối đa 2 lần tự sửa vẫn lỗi)

### Community 62 - "T34 · Minigame mẫu: Đố Vui Thẻ Bài thời gian thực (8 câu sinh từ `DECK_CARDS`)"
Cohesion: 0.22
Nodes (8): 1. Hằng số & logic thuần — `online/logic/quiz.js`, 2. Schema RTDB, 3. `online/transport/matchService.js` (thêm), 4. UI — `frontend/src/components/online/QuizGame.jsx`, 5. Ca kiểm thử (`frontend/tests/T34-*.test.mjs`), 6. Ràng buộc, 7. Câu hỏi chờ người dùng (không chặn), T34 · Minigame mẫu: Đố Vui Thẻ Bài thời gian thực (8 câu sinh từ `DECK_CARDS`)

### Community 63 - "ONLINE_DESIGN.md"
Cohesion: 0.18
Nodes (10): Chat, thử thách đội và kết quả, Chi phí và giới hạn, Dữ liệu, danh tính và quyền truy cập, Hiện trạng và điểm tích hợp, Phòng, vị trí và đồ họa, Rủi ro và tiêu chí kiểm tra, So sánh phương án, T18 · Thiết kế online cho Bến Vạn Sắc (+2 more)

### Community 64 - "T31 · Giao diện chat trong `/game3d` (kênh Vùng / Bạn bè, báo cáo, chặn)"
Cohesion: 0.25
Nodes (7): 1. Hành vi, 2. Logic thuần `online/logic/chatView.js`, 3. Hook `online/hooks/useChat.js`, 4. UI `components/online/ChatPanel.jsx`, 5. Ca kiểm thử (`frontend/tests/T31-*.test.mjs`), 6. Ràng buộc, T31 · Giao diện chat trong `/game3d` (kênh Vùng / Bạn bè, báo cáo, chặn)

### Community 65 - "matchMachine.js"
Cohesion: 0.06
Nodes (67): CANCEL_TEXT, ERROR_TEXT, errorText(), Leaderboards(), MATCH_VIEWS, MatchLobby(), secText(), ERROR_TEXT (+59 more)

### Community 67 - "Brief · Online T19–T27 theo phương án 0 đồng (người dùng chốt 2026-12-02)"
Cohesion: 0.33
Nodes (5): Brief · Online T19–T27 theo phương án 0 đồng (người dùng chốt 2026-12-02), Ràng buộc cứng, Thay thế cho các phần cần máy chủ, Việc của Architect, Yêu cầu kiến trúc

### Community 70 - "P8-online-regression.test.mjs"
Cohesion: 0.07
Nodes (32): STONE_LANTERNS, __dirname, SRC_DIR, __dirname, loadConfig(), loadMemoryStore(), loadNames(), loadTransport() (+24 more)

### Community 71 - "verify-t02-registry.mjs"
Cohesion: 0.16
Nodes (13): CARD_CATALOG, NPC_ANCHOR_BY_ID, NPC_ANCHORS, cabins, HALF_LENGTH, riverRocks, trees, EXPECTED_ANCHOR_IDS (+5 more)

### Community 73 - "content.js"
Cohesion: 0.13
Nodes (12): clueWords, guides, keepers, legacy, stops, trails, workshop(), dragon() (+4 more)

### Community 74 - "P10-online-regression.test.mjs"
Cohesion: 0.07
Nodes (36): RACE_SECONDS, REGIONS, SPAWN_V2, COOP_BY_ID, COOP_REWARD, applyQuery(), compareKeys(), compareValues() (+28 more)

### Community 76 - "shopItems.js"
Cohesion: 0.23
Nodes (8): applyShopAction(), EMPTY_SHOP, SHOP_GROUPS, SHOP_ITEMS, SHOP_NAME, HarborActivityDialog(), RECEIPTS, ShopModal()

### Community 77 - "useOnline"
Cohesion: 0.09
Nodes (29): ONLINE_ENABLED_KEY, lookSignature(), OFF, readStored(), useOnline(), hasOfflineParam(), LABELS, onlineGate() (+21 more)

### Community 78 - "HomePage.jsx"
Cohesion: 0.13
Nodes (23): AmbientParticles(), ChatWidget(), escapeHtml(), formatMessage(), SUGGESTIONS, HeritageCurtain(), NAV_ITEMS, Navbar() (+15 more)

### Community 80 - "roomService.js"
Cohesion: 0.21
Nodes (17): PLAYER_STALE_MS, ROOM_PREFIX, ROOM_SEATS_MAX, electHost(), createPoseSender(), freeSeat(), isLive(), liveCount() (+9 more)

### Community 81 - "getCardImage"
Cohesion: 0.18
Nodes (13): 0. Hiện trạng (Architect đã kiểm), 1. File & phạm vi, 2.1 `frontend/src/game/content/sealCards.js` (mới, logic thuần, không import), 2.2 `cardCatalog.js` (sửa, giữ API), 2.4 Hiển thị, 2. Interface, 3. Dữ liệu & tương thích, 4. Ca kiểm thử (QA viết `frontend/tests/T28-seal-cards.test.mjs`, `node --test`) (+5 more)

### Community 82 - "build-deck.mjs"
Cohesion: 0.17
Nodes (10): interact(), cards, count(), CSV, ids, missing, OUT, PUBLIC (+2 more)

### Community 83 - "T35 · Minigame Ghép Thẻ đối kháng 2 người — **ĐANG CHỜ NGƯỜI DÙNG CHỐT LUẬT** (`[~]`)"
Cohesion: 0.22
Nodes (8): 1. Luật đề xuất "Lật cặp", 2. Logic thuần — `online/logic/cardDuel.js`, 3. Schema RTDB & rules, 4. Service & UI, 5. Ca kiểm thử (`frontend/tests/T35-*.test.mjs`), 6. Ràng buộc, 7. Câu hỏi chờ người dùng (CHẶN task — trả lời xong Architect mở `[ ]`), T35 · Minigame Ghép Thẻ đối kháng 2 người — **ĐANG CHỜ NGƯỜI DÙNG CHỐT LUẬT** (`[~]`)

### Community 84 - "bots.js"
Cohesion: 0.23
Nodes (14): roomNow(), useRoom(), BOT_COLORS, botPose(), clampCount(), createBots(), createRng(), MAX_BOTS (+6 more)

### Community 85 - "T26 · Minigame Đua Thuyền Hoa Đăng nhiều người (10 cổng, 45 s, tốc độ công bằng)"
Cohesion: 0.29
Nodes (6): 1. Logic thuần — `online/logic/raceMatch.js`, 2. Dữ liệu & rules, 5. Ca kiểm thử (`frontend/tests/T26-*.test.mjs`), 6. Ràng buộc, 7. Câu hỏi chờ người dùng (không chặn — đã đặt mặc định), T26 · Minigame Đua Thuyền Hoa Đăng nhiều người (10 cổng, 45 s, tốc độ công bằng)

### Community 86 - "config.js"
Cohesion: 0.10
Nodes (32): CHAT_MAX_LEN, CHAT_MIN_INTERVAL_MS, CHAT_PER_MINUTE, DEFAULT_ONLINE_CONFIG, DM_RETENTION_MS, NAME_MAX, paths, REGION_IDS (+24 more)

### Community 88 - "playtest-expedition.mjs"
Cohesion: 0.27
Nodes (9): choose(), click(), evaluate(), replies, send(), socket, tab, tabs (+1 more)

### Community 90 - "getCardById"
Cohesion: 0.52
Nodes (6): getCardById(), ChallengeModal(), CustomNpcModal(), MatchStage(), ProofreadStage(), TimelineStage()

### Community 91 - "T27 · Hoàn thiện & an toàn online: rà rules toàn bộ nhánh `online/`, kiểm tĩnh rules, bảng kiểm thử 3 tài khoản, đo hiệu năng 8 người"
Cohesion: 0.20
Nodes (9): 1. Kiểm tĩnh rules — `scripts/check-rules.mjs` (tạo mới), 2. Rà & sửa `database.rules.json`, 3. `firebase.json`, 4. `docs/ONLINE_TEST_CHECKLIST.md` (tạo mới) — bảng kiểm thử 3 tài khoản, 5. Playtest — `scripts/playtest-harbor.mjs`, 6. Ca kiểm thử (`frontend/tests/T27-*.test.mjs`), 7. Ràng buộc, 8. Câu hỏi chờ người dùng (không chặn task — ảnh hưởng việc deploy) (+1 more)

### Community 92 - "FriendsPanel.jsx"
Cohesion: 0.17
Nodes (20): 6. Ca kiểm thử (`frontend/tests/T20-*.test.mjs`), ACTION_LABEL, ERROR_TEXT, errorText(), FriendsPanel(), ProfileFriendsSection(), StatusDot(), TABS (+12 more)

### Community 93 - "T24 · Hai thử thách hợp tác: Thắp 3 Trụ Đèn Đá cùng lúc (3 người) và Rương Đồng Tâm (2 người)"
Cohesion: 0.22
Nodes (8): 1. Định nghĩa thử thách (`online/logic/coop.js`), 2. Schema RTDB, 3. `online/transport/coopService.js`, 4. Thưởng vào ví hiện có — `useHarborProgress.js`, 5. Cảnh 3D & tương tác, 6. Ca kiểm thử (`frontend/tests/T24-*.test.mjs`), 7. Câu hỏi chờ người dùng (không chặn — đã đặt mặc định), T24 · Hai thử thách hợp tác: Thắp 3 Trụ Đèn Đá cùng lúc (3 người) và Rương Đồng Tâm (2 người)

### Community 94 - "LOG — Nhật Ký Tiến Độ Mở Rộng Quần Đảo Bến Vạn Sắc (V2)"
Cohesion: 0.15
Nodes (13): 2026-12-01 13:18 · T02 — `cardCatalog.js`, `npcAnchors.js` (12 ô neo) & `npcRegistry.js`, 2026-12-01 15:54 · T07 — Minimap giấy dó mực tàu (`MinimapHud.jsx`), 2026-12-01 16:44 · T07 (hoàn tất Pha 2) — Hoàn thiện Minimap giấy dó mực tàu, La bàn B-Đ-N-T & đồng bộ rào sương, 2026-12-01 17:19 · T08..T10 (hoàn tất Pha 3) — 15 Kho Báu 3D, Radar Rồng Hồng, Bản Đồ Xé Mảnh & 4 Câu Đố Môi Trường, 2026-12-01 18:02 · T11..T13 (hoàn tất Pha 4) — Câu Cá & Chai Thư, Đường Đua Thuyền Hoa Đăng & Sạp Phụ Kiện Rồng Hồng, 2026-12-01 18:54 · T16 (Pha 6) — Hệ Thống Âm Thanh V2 Theo 5 Vùng, 17 Sự Kiện & Bảng Chỉnh Âm Lượng, 2026-12-01 19:06 · T18 (Pha 7) — Tài Liệu Thiết Kế Kiến Trúc Online (`docs/ONLINE_DESIGN.md`), 2026-12-01 · 20:54 (UTC+7) · Tổng kiểm tra A–Z & Deploy Demo (+5 more)

### Community 95 - "ProfilePage.jsx"
Cohesion: 0.12
Nodes (23): Wardrobe(), AI_BACKEND_URL, AI_CHAT_ENDPOINT, app, auth, db, firebaseConfig, googleProvider (+15 more)

### Community 96 - "Phương án 0 đồng (đã duyệt 02/12/2026)"
Cohesion: 0.33
Nodes (6): Bảng thay thế, Lớp giao tiếp thay được, Phương án 0 đồng (đã duyệt 02/12/2026), Ràng buộc, Rủi ro chấp nhận ở quy mô demo/cuộc thi, Ước tính băng thông (hạn Spark 10 GB tải xuống/tháng, 100 kết nối đồng thời)

### Community 98 - "Adventure.jsx"
Cohesion: 0.21
Nodes (12): actions, Adventure(), Journey(), close(), story(), sync(), travel(), numeral() (+4 more)

### Community 100 - "NpcManager.jsx"
Cohesion: 0.23
Nodes (11): appendColoredPart(), buildNpcGeometries(), _euler, finalizeParts(), _mat, NpcManager(), _pos, _quat (+3 more)

### Community 102 - "ExplorePage.jsx"
Cohesion: 0.39
Nodes (7): CardThumb(), ExplorePage(), fmtNumber(), ImageSlot(), PROVINCE_LIST, useAnimatedStat(), provinceData

### Community 103 - "vvLearn.js"
Cohesion: 0.42
Nodes (8): findRelated(), key(), learnUrl(), matchScore(), norm(), readQuery(), relatedScore(), toArr()

### Community 104 - "RemotePlayers.jsx"
Cohesion: 0.33
Nodes (5): buildGeometries(), LACQUER_COLORS, MAX_REMOTE, RemotePlayers(), WATER_LEVEL

### Community 106 - "MinimapHud"
Cohesion: 0.60
Nodes (5): buildBaseMapCanvas(), mapCoordinate(), MinimapHud(), drawBackdrop(), 2026-12-01 18:28 · T14..T15 (hoàn tất Pha 5) — 7 Mảnh Ấn, Mở Khóa Đảo Sương Mù, Lễ Hội Hồi 4 & Hộ Chiếu PNG

## Knowledge Gaps
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `Archipelago.jsx`, `coop.js`, `playtest-harbor.mjs`, `GlbTravelers.jsx`, `Voyage.jsx`, `surface`, `soundscape`, `GameRoute.jsx`, `LivingWorld.jsx`, `useHarborProgress.js`, `terrain.js`, `chapters.js`, `fishing.js`, `puzzleActivity.js`, `P9-online-regression.test.mjs`, `TeamPanel.jsx`, `TreasureMapModal.jsx`, `matchMachine.js`, `shopItems.js`, `useOnline`, `HomePage.jsx`, `bots.js`, `getCardById`, `FriendsPanel.jsx`, `ProfilePage.jsx`, `Adventure.jsx`, `NpcManager.jsx`, `ExplorePage.jsx`, `RemotePlayers.jsx`?**
  _High betweenness centrality (0.108) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `Voyage()` (e.g. with `3. Nối vào cảnh — `Voyage.jsx`, `BoatRace.jsx`` and `4. UI — `frontend/src/components/online/RaceMatchHud.jsx``) actually correct?**
  _`Voyage()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `Archipelago.jsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1380952380952381 - nodes in this community are weakly interconnected._
- **Why does `createOnline()` connect `P10-online-regression.test.mjs` to `T21 · Chat (logic + dịch vụ): nhắn riêng 1-1, kênh vùng đảo, giới hạn tốc độ, lọc từ, báo cáo`, `matchMachine.js`, `T25-match-framework.test.mjs`, `T19 · Lớp giao tiếp online (store + transport) và hồ sơ công khai + mã bạn`, `T22 · Phòng khám phá & đồng bộ vị trí (logic + dịch vụ)`, `T23-teams.test.mjs`, `coop.js`, `T29 · Hiện diện online/offline/đang chơi nhiều tab + công tắc online`, `P8-online-regression.test.mjs`, `P9-online-regression.test.mjs`, `roomService.js`, `profileService.js`, `teams.js`, `friendCode.js`, `T25 · Khung minigame: sảnh, vào trận (≤ 8 ghế), sẵn sàng, đếm ngược, kết quả, bảng xếp hạng, chủ trận chuyển giao`, `config.js`, `FriendsPanel.jsx`, `T24 · Hai thử thách hợp tác: Thắp 3 Trụ Đèn Đá cùng lúc (3 người) và Rương Đồng Tâm (2 người)`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `GameRoute()` (e.g. with `4. UI — `frontend/src/components/online/RaceMatchHud.jsx`` and `0. Hiện trạng (Architect đã kiểm)`) actually correct?**
  _`GameRoute()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `ground.js` be split into smaller, more focused modules?**
  _Cohesion score 0.12333333333333334 - nodes in this community are weakly interconnected._
- **Why does `LOG — Nhật Ký Tiến Độ Mở Rộng Quần Đảo Bến Vạn Sắc (V2)` connect `LOG — Nhật Ký Tiến Độ Mở Rộng Quần Đảo Bến Vạn Sắc (V2)` to `npcRegistry.js`, `playtest-harbor.mjs`, `MinimapHud`, `getDeckCard`, `NpcManager.jsx`, `LivingWorld.jsx`, `terrain.js`?**
  _High betweenness centrality (0.035) - this node is a cross-community bridge._