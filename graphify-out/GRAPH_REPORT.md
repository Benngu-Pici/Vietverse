# Graph Report - Vietverse - demo  (2026-12-03)

## Corpus Check
- 215 files · ~352,098 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 26 file(s) not represented in the graph (top: .glb 10, (none) 5, .mind 4)

## Summary
- 1613 nodes · 3548 edges · 95 communities (85 shown, 10 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 168 edges (avg confidence: 0.92)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2a2ae98e`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- verify-t02-registry.mjs
- react
- useHelm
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
- StoryKeepers.jsx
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
- ProfilePage.jsx
- MinimapHud.jsx
- T22 · Phòng khám phá & đồng bộ vị trí (logic + dịch vụ)
- fishing.js
- puzzleActivity.js
- verify-t04-terrain.mjs
- T29 · Hiện diện online/offline/đang chơi nhiều tab + công tắc online
- orchestrator-legacy.ps1
- Adventure.jsx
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
- T20 · Kết bạn: tìm theo tên/mã, lời mời, danh bạ + trạng thái, chặn, chuyển bạn cũ
- architect.md
- builder.md
- agy.md
- CLAUDE.md
- chatService.js
- BoatRace.jsx
- T31 · Giao diện chat trong `/game3d` (kênh Vùng / Bạn bè, báo cáo, chặn)
- T23 · Lập đội: tạo/mời/nhận/rời, đội trưởng chuyển giao, tối đa 4 người, bảng Đội trong game
- FriendsPanel.jsx
- Brief · Online T19–T27 theo phương án 0 đồng (người dùng chốt 2026-12-02)
- T33-team-chat-minimap-room.test.mjs
- usePlayerLook.js
- package.json
- content.js
- RemotePlayers.jsx
- memoryStore.js
- NpcManager.jsx
- useOnline
- surface
- index.js
- roomService.js
- T28-seal-cards.test.mjs
- build-deck.mjs
- T35 · Minigame Ghép Thẻ đối kháng 2 người — **ĐANG CHỜ NGƯỜI DÙNG CHỐT LUẬT** (`[~]`)
- bots.js
- T26 · Minigame Đua Thuyền Hoa Đăng nhiều người (10 cổng, 45 s, tốc độ công bằng)
- nameKey
- CoopSites.jsx
- playtest-expedition.mjs
- DebugOverlay.jsx
- vvLearn.js
- T27 · Hoàn thiện & an toàn online: rà rules toàn bộ nhánh `online/`, kiểm tĩnh rules, bảng kiểm thử 3 tài khoản, đo hiệu năng 8 người
- T20-friends.test.mjs
- T24 · Hai thử thách hợp tác: Thắp 3 Trụ Đèn Đá cùng lúc (3 người) và Rương Đồng Tâm (2 người)
- P8-online-regression.test.mjs

## God Nodes (most connected - your core abstractions)
1. `react` - 69 edges
2. `Voyage()` - 47 edges
3. `GameRoute()` - 46 edges
4. `terrainHeight()` - 45 edges
5. `surface()` - 32 edges
6. `colorPart()` - 26 edges
7. `finishParts()` - 25 edges
8. `createOnline()` - 21 edges
9. `react-router-dom` - 21 edges
10. `three` - 21 edges

## Surprising Connections (you probably didn't know these)
- `Ước tính băng thông (hạn Spark 10 GB tải xuống/tháng, 100 kết nối đồng thời)` --references--> `useHarborProgress()`  [INFERRED]
  docs/ONLINE_DESIGN.md → frontend/src/game/progress/useHarborProgress.js
- `4. Thưởng vào ví hiện có — `useHarborProgress.js`` --references--> `useHarborProgress()`  [INFERRED]
  docs/specs/T24.md → frontend/src/game/progress/useHarborProgress.js
- `2026-12-01 15:54 · T07 — Minimap giấy dó mực tàu (`MinimapHud.jsx`)` --references--> `terrainHeight()`  [INFERRED]
  LOG.md → frontend/src/game/world/terrain.js
- `Pha 2 · Địa Hình Thế Giới Mở V2 (`140m × 140m`), Cầu Vòm Cao & Minimap` --references--> `terrainHeight()`  [INFERRED]
  TASKS.md → frontend/src/game/world/terrain.js
- `5.6 `database.rules.json` (tạo mới)` --references--> `nameKey()`  [INFERRED]
  docs/specs/T19.md → frontend/src/online/logic/names.js

## Import Cycles
- None detected.

## Communities (95 total, 10 thin omitted)

### Community 0 - "verify-t02-registry.mjs"
Cohesion: 0.10
Nodes (26): getNpcAnchor(), NPC_ANCHOR_BY_ID, NPC_ANCHORS, DEFAULT_APPEARANCE, DEFAULT_NPC_BY_ID, DEFAULT_NPCS, fetchHarborNpcs(), mergeNpcRecords() (+18 more)

### Community 1 - "react"
Cohesion: 0.08
Nodes (47): 0. Hiện trạng (Architect đã kiểm), App(), GameRoute, PreserveQueryRedirect(), AmbientParticles(), ChatWidget(), escapeHtml(), formatMessage() (+39 more)

### Community 3 - "ground.js"
Cohesion: 0.12
Nodes (23): bankHeight(), bankRings, BRIDGE_END, bridgePosts, CAMERA_ANGLE, canRow(), clearLine(), deckHeight() (+15 more)

### Community 4 - "T19 · Lớp giao tiếp online (store + transport) và hồ sơ công khai + mã bạn"
Cohesion: 0.11
Nodes (17): 1. Kiến trúc chung, 2. Interface `OnlineStore` (cả firebaseStore và memoryStore cài đúng), 3. Quy ước dữ liệu & rules, 4. Quy ước kiểm thử (QA), 5.1 `online/config.js`, 5.2 `online/logic/friendCode.js`, 5.3 `online/logic/names.js`, 5.4 Schema RTDB (+9 more)

### Community 5 - "test_ai.py"
Cohesion: 0.12
Nodes (12): chat(), health(), index(), is_rate_limited(), serve_file_or_page(), ask(), find_col(), looks_corrupted() (+4 more)

### Community 6 - "T23-teams.test.mjs"
Cohesion: 0.28
Nodes (8): __dirname, loadConfig(), loadMemoryStore(), loadTeamsLogic(), loadTransport(), REPO_ROOT, setupClients(), SRC_DIR

### Community 7 - "coop.js"
Cohesion: 0.23
Nodes (14): useCoopChallenges(), COOP_BY_ID, COOP_CHALLENGES, COOP_RESULT_COOLDOWN_MS, COOP_REWARD, coopAvailable(), coopClaimId(), coopLitMask() (+6 more)

### Community 8 - "build_travelers.py"
Cohesion: 0.17
Nodes (15): ao_dai(), bands(), build(), build_female(), build_studio(), figure(), hair_cap(), joint() (+7 more)

### Community 9 - "playtest-harbor.mjs"
Cohesion: 0.14
Nodes (32): CAMERA_ANGLE, at(), [base = 'http://127.0.0.1:5195', port = '9338', dayScreenshot, festivalScreenshot], click(), clickControl(), clickGround(), closeWithEscape(), downloads (+24 more)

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
Cohesion: 0.24
Nodes (18): defaultLook, ImportedActor(), LittleDragon(), ModelBoundary, AccessoryMesh(), DragonNeckwear(), DragonScarfTail(), lanternGeometry() (+10 more)

### Community 21 - "Voyage.jsx"
Cohesion: 0.13
Nodes (20): 3. Nối vào cảnh — `Voyage.jsx`, `BoatRace.jsx`, crossesRaceGate(), raceBoostAt(), fishingCatch(), getDefaultNpcs(), treasureIsUnlocked(), treasureIsVisible(), PLAYER_RADIUS (+12 more)

### Community 22 - "StoryKeepers.jsx"
Cohesion: 0.15
Nodes (17): createBannerTexture(), createSignTexture(), StoryKeepers(), VietverseBrandSignage(), WorldRestoration(), accessoryShop, cabins, Harbor() (+9 more)

### Community 23 - "T25 · Khung minigame: sảnh, vào trận (≤ 8 ghế), sẵn sàng, đếm ngược, kết quả, bảng xếp hạng, chủ trận chuyển giao"
Cohesion: 0.14
Nodes (13): 1. Hằng số — `online/logic/matchMachine.js`, 2. Schema RTDB, 3.1 Hàm trạng thái, 3.2 Plugin & việc của chủ trận, 3. Logic thuần — `online/logic/matchMachine.js`, 4. `online/transport/matchService.js`, 5. Hook `online/hooks/useMatch.js`, 6. UI — `frontend/src/components/online/MatchLobby.jsx` (+5 more)

### Community 24 - "getDeckCard"
Cohesion: 0.14
Nodes (12): 1. Đồng bộ dữ liệu (Firebase Auth + RTDB/Firestore), 2. SEO & truy cập, 3. Hiệu năng tải trang, 4. Thẩm mỹ & cấu trúc, 5. Tự kiểm trước khi bàn giao, Vietverse · Kỹ năng Web, 7 Mảnh Ấn → lá trong bộ mới (`DECK_CARDS`), Brief · T28 Thẻ bài phần 2 (chốt 2026-12-03, người dùng giao Claude quyết định) (+4 more)

### Community 25 - "soundscape"
Cohesion: 0.10
Nodes (23): makeAmbience(), makeEffectNoise(), NIGHT_LEVEL, REGION_MIX, soundscape(), noise(), notes(), tone() (+15 more)

### Community 26 - "GameRoute.jsx"
Cohesion: 0.11
Nodes (33): 4. UI — `frontend/src/components/online/RaceMatchHud.jsx`, ATLAS_ENTRIES, canAccessMistIsland(), CHAPTER_BY_ID, CHAPTERS, countHeritageSeals(), HERITAGE_SEALS, MIST_SEALS_REQUIRED (+25 more)

### Community 27 - "NpcManager.jsx"
Cohesion: 0.06
Nodes (43): ChatPanel(), errorText(), hhmm(), isTypingTarget(), pad2(), REASON_LABELS, SenderMenu(), ChatPanel (+35 more)

### Community 28 - "orchestrator.ps1"
Cohesion: 0.16
Nodes (15): Cleanup-OrphanPreview(), Clear-BatchFiles(), Finalize-Batch(), First-Line(), Get-NextBatch(), Get-WorkspaceStamp(), Mark-TasksDone(), Notify() (+7 more)

### Community 29 - "LivingWorld.jsx"
Cohesion: 0.06
Nodes (76): beamBetween(), box(), colorPart(), DRUM_SOCKETS, finishParts(), makeBambooHill(), makeBridges(), beam() (+68 more)

### Community 30 - "useHarborProgress.js"
Cohesion: 0.23
Nodes (21): applyShopAction(), sanitizeShop(), activitiesFrom(), addExpedition(), applyOnlineReward(), EMPTY_STATE, expeditionFrom(), GUEST (+13 more)

### Community 31 - "terrain.js"
Cohesion: 0.13
Nodes (33): 4. Mã nguồn sẵn có cần dùng lại, applyRamp(), BOAT_HULL_RADIUS, BOAT_MIN_DEPTH, BRIDGE_META, bridgeAt(), bridgeClearance(), clamp() (+25 more)

### Community 32 - "neo4j"
Cohesion: 0.12
Nodes (15): NEO4J_AUTH, interval, retries, test, timeout, name, environment, healthcheck (+7 more)

### Community 33 - "T21 · Chat (logic + dịch vụ): nhắn riêng 1-1, kênh vùng đảo, giới hạn tốc độ, lọc từ, báo cáo"
Cohesion: 0.17
Nodes (11): 1. Hằng số (`online/config.js`), 2. Schema RTDB, 3. Logic thuần, 4. `online/transport/chatService.js`, 5. Ca kiểm thử (`frontend/tests/T21-*.test.mjs`), 6. Ràng buộc, 7. Câu hỏi chờ người dùng (không chặn — đã đặt mặc định), `online/logic/bannedWords.js` (+3 more)

### Community 34 - "ProfilePage.jsx"
Cohesion: 0.12
Nodes (17): firebase@^10.14.1, AI_BACKEND_URL, app, auth, db, firebaseConfig, googleProvider, rtdb (+9 more)

### Community 35 - "MinimapHud.jsx"
Cohesion: 0.17
Nodes (14): buildBaseMapCanvas(), LABEL_OFFSETS, mapCoordinate(), MinimapHud(), drawBackdrop(), BRIDGES, MIST_BARRIER, MOORING_V2 (+6 more)

### Community 36 - "T22 · Phòng khám phá & đồng bộ vị trí (logic + dịch vụ)"
Cohesion: 0.17
Nodes (11): 1. Hằng số (`online/config.js`), 2. Schema RTDB, 3. Logic thuần, 4. `online/transport/roomService.js`, 5. Ca kiểm thử (`frontend/tests/T22-*.test.mjs`), 6. Ràng buộc, `online/logic/hostElection.js`, `online/logic/interpolation.js` (+3 more)

### Community 37 - "fishing.js"
Cohesion: 0.13
Nodes (18): FISH, FISHING_DURATION, FISHING_LOOT_BY_ID, fishingNeedle(), LOOT, MEMORY_BOTTLE, POTTERY, TOTAL_WEIGHT (+10 more)

### Community 38 - "puzzleActivity.js"
Cohesion: 0.13
Nodes (21): DRUM_PLAZA, activatePuzzle(), advancePuzzles(), beacon, createPuzzleActivity(), distanceTo(), DRUM_NOTES, expeditionSurface() (+13 more)

### Community 39 - "verify-t04-terrain.mjs"
Cohesion: 0.09
Nodes (24): BOAT_HEADROOM, canRow(), DRY_LAND_HEIGHT, SKIFF_START_V2, anchorReport, eastArch, eastLanding, mistApproach (+16 more)

### Community 40 - "T29 · Hiện diện online/offline/đang chơi nhiều tab + công tắc online"
Cohesion: 0.20
Nodes (9): 1. Hành vi, 2. Schema RTDB, 3. Logic thuần `online/logic/presence.js`, 4. `online/transport/presenceService.js`, 5. Hook `online/hooks/useOnline.js`, 6. Nối vào `/game3d`, 7. Ca kiểm thử (`frontend/tests/T29-*.test.mjs`), 8. Ràng buộc (+1 more)

### Community 41 - "orchestrator-legacy.ps1"
Cohesion: 0.20
Nodes (8): Clean-StaleArtifacts(), Cleanup-OrphanPreview(), Notify(), Remove-TempFile(), Resolve-ClaudeCmd(), Resolve-CoderCmd(), Resolve-CodexCmd(), Run-Agent()

### Community 42 - "Adventure.jsx"
Cohesion: 0.18
Nodes (14): actions, Adventure(), Journey(), close(), interact(), story(), sync(), travel() (+6 more)

### Community 43 - "TeamPanel.jsx"
Cohesion: 0.13
Nodes (17): ERROR_TEXT, errorText(), LeaderHat(), remainText(), TeamPanel(), TeamPanel, TEAM_INVITE_TTL_MS, TEAM_MAX (+9 more)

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
Cohesion: 0.15
Nodes (18): 6. Ca kiểm thử (QA viết `frontend/tests/T19-*.test.mjs`), 5. Ca kiểm thử (`frontend/tests/T34-*.test.mjs`), FRIEND_CODE_ALPHABET, FRIEND_CODE_LENGTH, FRIEND_CODE_PREFIX, NAME_MIN, PROFILE_SEARCH_LIMIT, generateFriendCode() (+10 more)

### Community 50 - "config.js"
Cohesion: 0.09
Nodes (25): INTERP_DELAY_MS, INTERP_MAX_EXTRAP_MS, INTERP_SNAP_DIST, POSE_KEEPALIVE_MS, POSE_MIN_MOVE, POSE_MIN_TURN, WORLD_LIMIT, lerpAngle() (+17 more)

### Community 51 - "QA / Tester · Vietverse Bến Vạn Sắc"
Cohesion: 0.33
Nodes (5): Công cụ kiểm thử (không cài thư viện mới), Giới hạn chung, MODE: VERIFY (sau khi Builder bàn giao HANDOFF.md), MODE: WRITE-TESTS (trước khi Builder code), QA / Tester · Vietverse Bến Vạn Sắc

### Community 52 - "Reviewer / Auditor · Vietverse Bến Vạn Sắc"
Cohesion: 0.33
Nodes (5): Danh mục kiểm tra, Mức độ, Phạm vi rà, Reviewer / Auditor · Vietverse Bến Vạn Sắc, Đầu ra (in ra màn hình, không ghi file)

### Community 53 - "teams.js"
Cohesion: 0.26
Nodes (14): sanitizeDisplayName(), asMap(), canInvite(), freeTeamSlot(), initialOf(), inviteValid(), nextLeader(), teammateDots() (+6 more)

### Community 54 - "T20 · Kết bạn: tìm theo tên/mã, lời mời, danh bạ + trạng thái, chặn, chuyển bạn cũ"
Cohesion: 0.22
Nodes (8): 1. Schema RTDB, 2. Logic thuần `online/logic/friends.js`, 3. `online/transport/friendsService.js`, 4. Hook `online/hooks/useFriends.js`, 5. UI `components/online/FriendsPanel.jsx` + `components/online/online.css`, 7. Ràng buộc, T20 · Kết bạn: tìm theo tên/mã, lời mời, danh bạ + trạng thái, chặn, chuyển bạn cũ, presenceLabel()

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
Nodes (32): CHAT_MAX_LEN, CHAT_MIN_INTERVAL_MS, CHAT_PER_MINUTE, DEFAULT_ONLINE_CONFIG, DM_RETENTION_MS, NAME_MAX, ONLINE_ROOT, REGION_IDS (+24 more)

### Community 63 - "BoatRace.jsx"
Cohesion: 0.20
Nodes (11): BOOST_FROM, BOOST_HALF_WIDTH, BOOST_TO, RACE_BOOST, RACE_GATES, RACE_HALF_WIDTH, RACE_MOORING, RACE_SECONDS (+3 more)

### Community 64 - "T31 · Giao diện chat trong `/game3d` (kênh Vùng / Bạn bè, báo cáo, chặn)"
Cohesion: 0.25
Nodes (7): 1. Hành vi, 2. Logic thuần `online/logic/chatView.js`, 3. Hook `online/hooks/useChat.js`, 4. UI `components/online/ChatPanel.jsx`, 5. Ca kiểm thử (`frontend/tests/T31-*.test.mjs`), 6. Ràng buộc, T31 · Giao diện chat trong `/game3d` (kênh Vùng / Bạn bè, báo cáo, chặn)

### Community 65 - "T23 · Lập đội: tạo/mời/nhận/rời, đội trưởng chuyển giao, tối đa 4 người, bảng Đội trong game"
Cohesion: 0.22
Nodes (8): 1. Hằng số (`online/config.js`), 2. Schema RTDB, 3. Logic thuần `online/logic/teams.js`, 4. `online/transport/teamService.js`, 5. Hook & UI, 6. Ca kiểm thử (`frontend/tests/T23-*.test.mjs`), 7. Ràng buộc, T23 · Lập đội: tạo/mời/nhận/rời, đội trưởng chuyển giao, tối đa 4 người, bảng Đội trong game

### Community 66 - "FriendsPanel.jsx"
Cohesion: 0.16
Nodes (22): 6. Ca kiểm thử (`frontend/tests/T20-*.test.mjs`), ACTION_LABEL, ERROR_TEXT, errorText(), FriendsPanel(), ProfileFriendsSection(), StatusDot(), TABS (+14 more)

### Community 67 - "Brief · Online T19–T27 theo phương án 0 đồng (người dùng chốt 2026-12-02)"
Cohesion: 0.33
Nodes (5): Brief · Online T19–T27 theo phương án 0 đồng (người dùng chốt 2026-12-02), Ràng buộc cứng, Thay thế cho các phần cần máy chủ, Việc của Architect, Yêu cầu kiến trúc

### Community 70 - "T33-team-chat-minimap-room.test.mjs"
Cohesion: 0.08
Nodes (25): __dirname, SRC_DIR, __dirname, loadConfig(), loadMemoryStore(), loadNames(), loadTransport(), ONLINE_DIR (+17 more)

### Community 71 - "usePlayerLook.js"
Cohesion: 0.29
Nodes (8): Wardrobe(), coats, guestLookKey, hats, normalizeLook(), readGuestLook(), Explorer(), usePlayerLook()

### Community 72 - "package.json"
Cohesion: 0.11
Nodes (21): dependencies, react@^18.3.1, react-dom@^18.3.1, react-router-dom@^6.28.0, @react-three/drei@9.122.0, @react-three/fiber@8.18.0, devDependencies, vite@^5.4.11 (+13 more)

### Community 73 - "content.js"
Cohesion: 0.12
Nodes (14): three@0.170.0, clueWords, guides, keepers, legacy, stops, trails, workshop() (+6 more)

### Community 74 - "RemotePlayers.jsx"
Cohesion: 0.22
Nodes (7): buildGeometries(), LACQUER_COLORS, MAX_REMOTE, RemotePlayers(), profiles, useHarborQuality(), @react-three/fiber

### Community 75 - "memoryStore.js"
Cohesion: 0.28
Nodes (10): applyQuery(), compareKeys(), compareValues(), createMemoryBackend(), isObj(), isSv(), normalize(), rank() (+2 more)

### Community 76 - "NpcManager.jsx"
Cohesion: 0.23
Nodes (11): appendColoredPart(), buildNpcGeometries(), _euler, finalizeParts(), _mat, NpcManager(), _pos, _quat (+3 more)

### Community 77 - "useOnline"
Cohesion: 0.05
Nodes (47): Bảng thay thế, Chat, thử thách đội và kết quả, Chi phí và giới hạn, Dữ liệu, danh tính và quyền truy cập, Hiện trạng và điểm tích hợp, Lớp giao tiếp thay được, Phòng, vị trí và đồ họa, Phương án 0 đồng (đã duyệt 02/12/2026) (+39 more)

### Community 78 - "surface"
Cohesion: 0.24
Nodes (10): Mark(), MemoryInk(), rubbings, rubbingTexture(), surface(), DIG_DURATION, DIG_IMPACT, isTreasureLockLit() (+2 more)

### Community 79 - "index.js"
Cohesion: 0.14
Nodes (16): STONE_LANTERNS, paths, createFirebaseOnline(), createOnline(), pickRemoteConfig(), createPresenceService(), __dirname, REPO_ROOT (+8 more)

### Community 80 - "roomService.js"
Cohesion: 0.22
Nodes (16): PLAYER_STALE_MS, ROOM_PREFIX, ROOM_SEATS_MAX, electHost(), createPoseSender(), freeSeat(), isLive(), liveCount() (+8 more)

### Community 81 - "T28-seal-cards.test.mjs"
Cohesion: 0.06
Nodes (38): 1. File & phạm vi, 2.1 `frontend/src/game/content/sealCards.js` (mới, logic thuần, không import), 2.2 `cardCatalog.js` (sửa, giữ API), 2.3 `chapters.js`, 2.4 Hiển thị, 2. Interface, 3. Dữ liệu & tương thích, 4. Ca kiểm thử (QA viết `frontend/tests/T28-seal-cards.test.mjs`, `node --test`) (+30 more)

### Community 82 - "build-deck.mjs"
Cohesion: 0.20
Nodes (8): cards, CSV, ids, missing, OUT, PUBLIC, ROOT, rows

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
Cohesion: 0.25
Nodes (7): 1. Hằng số & logic thuần — `online/logic/quiz.js`, 2. Schema RTDB, 3. `online/transport/matchService.js` (thêm), 4. UI — `frontend/src/components/online/QuizGame.jsx`, 6. Ràng buộc, 7. Câu hỏi chờ người dùng (không chặn), T34 · Minigame mẫu: Đố Vui Thẻ Bài thời gian thực (8 câu sinh từ `DECK_CARDS`)

### Community 87 - "CoopSites.jsx"
Cohesion: 0.27
Nodes (9): CHEST_Y, CoopSites(), makeChest(), mergeParts(), RING_IDLE, RING_LIT, tintedPart(), COOP_CHEST (+1 more)

### Community 88 - "playtest-expedition.mjs"
Cohesion: 0.31
Nodes (9): choose(), click(), evaluate(), replies, send(), socket, tab, tabs (+1 more)

### Community 89 - "DebugOverlay.jsx"
Cohesion: 0.25
Nodes (8): DEBUG_TELEPORT_BY_ID, DEBUG_TELEPORT_SPOTS, DebugOverlay(), DRAW_CALL_BUDGET, formatTriangles(), parseDebugQuery(), styles, 2026-12-01 12:16 · T01 — Chế độ `?debug` & dịch chuyển nhanh `?debug&tp=`

### Community 90 - "vvLearn.js"
Cohesion: 0.42
Nodes (8): findRelated(), key(), learnUrl(), matchScore(), norm(), readQuery(), relatedScore(), toArr()

### Community 91 - "T27 · Hoàn thiện & an toàn online: rà rules toàn bộ nhánh `online/`, kiểm tĩnh rules, bảng kiểm thử 3 tài khoản, đo hiệu năng 8 người"
Cohesion: 0.20
Nodes (9): 1. Kiểm tĩnh rules — `scripts/check-rules.mjs` (tạo mới), 2. Rà & sửa `database.rules.json`, 3. `firebase.json`, 4. `docs/ONLINE_TEST_CHECKLIST.md` (tạo mới) — bảng kiểm thử 3 tài khoản, 5. Playtest — `scripts/playtest-harbor.mjs`, 6. Ca kiểm thử (`frontend/tests/T27-*.test.mjs`), 7. Ràng buộc, 8. Câu hỏi chờ người dùng (không chặn task — ảnh hưởng việc deploy) (+1 more)

### Community 92 - "T20-friends.test.mjs"
Cohesion: 0.32
Nodes (7): __dirname, loadConfig(), loadFriendsLogic(), loadMemoryStore(), loadTransport(), REPO_ROOT, setupTwoUsers()

### Community 93 - "T24 · Hai thử thách hợp tác: Thắp 3 Trụ Đèn Đá cùng lúc (3 người) và Rương Đồng Tâm (2 người)"
Cohesion: 0.22
Nodes (8): 1. Định nghĩa thử thách (`online/logic/coop.js`), 2. Schema RTDB, 3. `online/transport/coopService.js`, 4. Thưởng vào ví hiện có — `useHarborProgress.js`, 5. Cảnh 3D & tương tác, 6. Ca kiểm thử (`frontend/tests/T24-*.test.mjs`), 7. Câu hỏi chờ người dùng (không chặn — đã đặt mặc định), T24 · Hai thử thách hợp tác: Thắp 3 Trụ Đèn Đá cùng lúc (3 người) và Rương Đồng Tâm (2 người)

### Community 94 - "P8-online-regression.test.mjs"
Cohesion: 0.25
Nodes (7): CARD_CATALOG, REGIONS, SPAWN_V2, TELEPORT_SPOTS_V2, __dirname, REPO_ROOT, SRC_DIR

## Knowledge Gaps
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `useHelm`, `GlbTravelers.jsx`, `Voyage.jsx`, `StoryKeepers.jsx`, `soundscape`, `GameRoute.jsx`, `NpcManager.jsx`, `LivingWorld.jsx`, `useHarborProgress.js`, `ProfilePage.jsx`, `MinimapHud.jsx`, `fishing.js`, `puzzleActivity.js`, `Adventure.jsx`, `TeamPanel.jsx`, `TreasureMapModal.jsx`, `BoatRace.jsx`, `FriendsPanel.jsx`, `usePlayerLook.js`, `package.json`, `RemotePlayers.jsx`, `NpcManager.jsx`, `useOnline`, `surface`, `T28-seal-cards.test.mjs`, `bots.js`, `CoopSites.jsx`, `DebugOverlay.jsx`?**
  _High betweenness centrality (0.109) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `Voyage()` (e.g. with `3. Nối vào cảnh — `Voyage.jsx`, `BoatRace.jsx`` and `4. UI — `frontend/src/components/online/RaceMatchHud.jsx``) actually correct?**
  _`Voyage()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `verify-t02-registry.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.0989247311827957 - nodes in this community are weakly interconnected._
- **Why does `createOnline()` connect `index.js` to `T23 · Lập đội: tạo/mời/nhận/rời, đội trưởng chuyển giao, tối đa 4 người, bảng Đội trong game`, `T21 · Chat (logic + dịch vụ): nhắn riêng 1-1, kênh vùng đảo, giới hạn tốc độ, lọc từ, báo cáo`, `FriendsPanel.jsx`, `T19 · Lớp giao tiếp online (store + transport) và hồ sơ công khai + mã bạn`, `T22 · Phòng khám phá & đồng bộ vị trí (logic + dịch vụ)`, `T33-team-chat-minimap-room.test.mjs`, `coop.js`, `T29 · Hiện diện online/offline/đang chơi nhiều tab + công tắc online`, `roomService.js`, `profileService.js`, `teams.js`, `T20 · Kết bạn: tìm theo tên/mã, lời mời, danh bạ + trạng thái, chặn, chuyển bạn cũ`, `T25 · Khung minigame: sảnh, vào trận (≤ 8 ghế), sẵn sàng, đếm ngược, kết quả, bảng xếp hạng, chủ trận chuyển giao`, `P8-online-regression.test.mjs`, `T24 · Hai thử thách hợp tác: Thắp 3 Trụ Đèn Đá cùng lúc (3 người) và Rương Đồng Tâm (2 người)`, `chatService.js`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Are the 3 inferred relationships involving `GameRoute()` (e.g. with `4. UI — `frontend/src/components/online/RaceMatchHud.jsx`` and `0. Hiện trạng (Architect đã kiểm)`) actually correct?**
  _`GameRoute()` has 3 INFERRED edges - model-reasoned connections that need verification._
- **Should `react` be split into smaller, more focused modules?**
  _Cohesion score 0.07981220657276995 - nodes in this community are weakly interconnected._
- **Why does `nameKey()` connect `profileService.js` to `FriendsPanel.jsx`, `T19 · Lớp giao tiếp online (store + transport) và hồ sơ công khai + mã bạn`, `useOnline`, `nameKey`, `T27 · Hoàn thiện & an toàn online: rà rules toàn bộ nhánh `online/`, kiểm tĩnh rules, bảng kiểm thử 3 tài khoản, đo hiệu năng 8 người`?**
  _High betweenness centrality (0.028) - this node is a cross-community bridge._