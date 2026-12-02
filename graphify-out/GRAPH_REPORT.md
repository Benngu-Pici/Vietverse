# Graph Report - Vietverse - demo  (2026-12-02)

## Corpus Check
- 179 files · ~301,685 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 26 file(s) not represented in the graph (top: .glb 10, (none) 5, .mind 4)

## Summary
- 1300 nodes · 2708 edges · 85 communities (76 shown, 9 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 83 edges (avg confidence: 0.9)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7136b15a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- ground.js
- react
- GameRoute.jsx
- GlbTravelers.jsx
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
- MinimapHud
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
- config.js
- terrainHeight
- QA / Tester · Vietverse Bến Vạn Sắc
- Reviewer / Auditor · Vietverse Bến Vạn Sắc
- LOG — Nhật Ký Tiến Độ Mở Rộng Quần Đảo Bến Vạn Sắc (V2)
- T20 · Kết bạn: tìm theo tên/mã, lời mời, danh bạ + trạng thái, chặn, chuyển bạn cũ
- architect.md
- builder.md
- agy.md
- CLAUDE.md
- T23 · Lập đội: tạo/mời/nhận/rời, đội trưởng chuyển giao, tối đa 4 người, bảng Đội trong game
- T34 · Minigame mẫu: Đố Vui Thẻ Bài thời gian thực (8 câu sinh từ `DECK_CARDS`)
- T31 · Giao diện chat trong `/game3d` (kênh Vùng / Bạn bè, báo cáo, chặn)
- npcRegistry.js
- bridgeDeckHeight
- Brief · Online T19–T27 theo phương án 0 đồng (người dùng chốt 2026-12-02)
- T19-online-core-profile.test.mjs
- FriendsPanel.jsx
- T29-presence-gate.test.mjs
- colorPart
- T18 · Thiết kế online cho Bến Vạn Sắc
- memoryStore.js
- MemoryInk.jsx
- useOnline.js
- friends.js
- index.js
- T27 · Hoàn thiện & an toàn online: rà rules toàn bộ nhánh `online/`, kiểm tĩnh rules, bảng kiểm thử 3 tài khoản, đo hiệu năng 8 người
- Vietverse · Kỹ năng Web
- T24 · Hai thử thách hợp tác: Thắp 3 Trụ Đèn Đá cùng lúc (3 người) và Rương Đồng Tâm (2 người)
- T35 · Minigame Ghép Thẻ đối kháng 2 người — **ĐANG CHỜ NGƯỜI DÙNG CHỐT LUẬT** (`[~]`)
- T26 · Minigame Đua Thuyền Hoa Đăng nhiều người (10 cổng, 45 s, tốc độ công bằng)

## God Nodes (most connected - your core abstractions)
1. `react` - 61 edges
2. `terrainHeight()` - 45 edges
3. `Voyage()` - 43 edges
4. `GameRoute()` - 33 edges
5. `surface()` - 28 edges
6. `colorPart()` - 26 edges
7. `finishParts()` - 25 edges
8. `react-router-dom` - 21 edges
9. `App()` - 20 edges
10. `LegacyModuleHost()` - 19 edges

## Surprising Connections (you probably didn't know these)
- `2026-12-01 17:19 · T08..T10 (hoàn tất Pha 3) — 15 Kho Báu 3D, Radar Rồng Hồng, Bản Đồ Xé Mảnh & 4 Câu Đố Môi Trường` --references--> `TreasureMapModal()`  [INFERRED]
  LOG.md → frontend/src/game/ui/TreasureMapModal.jsx
- `2026-12-01 15:54 · T07 — Minimap giấy dó mực tàu (`MinimapHud.jsx`)` --references--> `terrainHeight()`  [INFERRED]
  LOG.md → frontend/src/game/world/terrain.js
- `Pha 2 · Địa Hình Thế Giới Mở V2 (`140m × 140m`), Cầu Vòm Cao & Minimap` --references--> `terrainHeight()`  [INFERRED]
  TASKS.md → frontend/src/game/world/terrain.js
- `Ước tính băng thông (hạn Spark 10 GB tải xuống/tháng, 100 kết nối đồng thời)` --references--> `useHarborProgress()`  [INFERRED]
  docs/ONLINE_DESIGN.md → frontend/src/game/progress/useHarborProgress.js
- `1. Kiến trúc chung` --references--> `useHarborProgress()`  [INFERRED]
  docs/specs/T19.md → frontend/src/game/progress/useHarborProgress.js

## Import Cycles
- None detected.

## Communities (85 total, 9 thin omitted)

### Community 0 - "ground.js"
Cohesion: 0.12
Nodes (23): bankHeight(), bankRings, BRIDGE_END, bridgePosts, CAMERA_ANGLE, canRow(), clearLine(), deckHeight() (+15 more)

### Community 1 - "react"
Cohesion: 0.06
Nodes (60): App(), GameRoute, PreserveQueryRedirect(), AmbientParticles(), ChatWidget(), escapeHtml(), formatMessage(), SUGGESTIONS (+52 more)

### Community 2 - "GameRoute.jsx"
Cohesion: 0.09
Nodes (23): 4. UI — `frontend/src/components/online/RaceMatchHud.jsx`, Joystick(), useHelm(), CanvasBoundary, EmoteIcon(), EMOTES, FriendsPanel, GameRoute() (+15 more)

### Community 3 - "GlbTravelers.jsx"
Cohesion: 0.07
Nodes (50): dependencies, firebase@^10.14.1, react@^18.3.1, react-dom@^18.3.1, react-router-dom@^6.28.0, @react-three/drei@9.122.0, @react-three/fiber@8.18.0, three@0.170.0 (+42 more)

### Community 4 - "T19 · Lớp giao tiếp online (store + transport) và hồ sơ công khai + mã bạn"
Cohesion: 0.11
Nodes (18): 1. Kiến trúc chung, 2. Interface `OnlineStore` (cả firebaseStore và memoryStore cài đúng), 3. Quy ước dữ liệu & rules, 4. Quy ước kiểm thử (QA), 5.1 `online/config.js`, 5.2 `online/logic/friendCode.js`, 5.3 `online/logic/names.js`, 5.4 Schema RTDB (+10 more)

### Community 5 - "test_ai.py"
Cohesion: 0.12
Nodes (12): chat(), health(), index(), is_rate_limited(), serve_file_or_page(), ask(), find_col(), looks_corrupted() (+4 more)

### Community 6 - "Adventure.jsx"
Cohesion: 0.08
Nodes (25): actions, Adventure(), Journey(), close(), story(), sync(), travel(), numeral() (+17 more)

### Community 7 - "vvLearn.js"
Cohesion: 0.42
Nodes (8): findRelated(), key(), learnUrl(), matchScore(), norm(), readQuery(), relatedScore(), toArr()

### Community 8 - "build_travelers.py"
Cohesion: 0.17
Nodes (15): ao_dai(), bands(), build(), build_female(), build_studio(), figure(), hair_cap(), joint() (+7 more)

### Community 9 - "playtest-harbor.mjs"
Cohesion: 0.13
Nodes (33): CAMERA_ANGLE, SPAWN_V2, at(), [base = 'http://127.0.0.1:5195', port = '9338', dayScreenshot, festivalScreenshot], click(), clickControl(), clickGround(), closeWithEscape() (+25 more)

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
Cohesion: 0.06
Nodes (27): cards, CSV, ids, missing, OUT, PUBLIC, ROOT, rows (+19 more)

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
Cohesion: 0.17
Nodes (23): AtmosphereParticles(), BambooGrove(), COLOR, DUMMY, EffectParticles(), FESTIVAL_COLORS, FestivalLights(), FloatingSampan() (+15 more)

### Community 21 - "Voyage.jsx"
Cohesion: 0.12
Nodes (24): 3. Nối vào cảnh — `Voyage.jsx`, `BoatRace.jsx`, crossesRaceGate(), raceBoostAt(), treasureIsUnlocked(), treasureIsVisible(), createPuzzleActivity(), PLAYER_RADIUS, DIG_DURATION (+16 more)

### Community 22 - "surface"
Cohesion: 0.14
Nodes (20): createBannerTexture(), createSignTexture(), StoryKeepers(), VietverseBrandSignage(), WorldRestoration(), CHAPTERS, accessoryShop, cabins (+12 more)

### Community 23 - "T25 · Khung minigame: sảnh, vào trận (≤ 8 ghế), sẵn sàng, đếm ngược, kết quả, bảng xếp hạng, chủ trận chuyển giao"
Cohesion: 0.14
Nodes (13): 1. Hằng số — `online/logic/matchMachine.js`, 2. Schema RTDB, 3.1 Hàm trạng thái, 3.2 Plugin & việc của chủ trận, 3. Logic thuần — `online/logic/matchMachine.js`, 4. `online/transport/matchService.js`, 5. Hook `online/hooks/useMatch.js`, 6. UI — `frontend/src/components/online/MatchLobby.jsx` (+5 more)

### Community 24 - "verify-t04-terrain.mjs"
Cohesion: 0.09
Nodes (24): BOAT_HEADROOM, canRow(), DRY_LAND_HEIGHT, SKIFF_START_V2, anchorReport, eastArch, eastLanding, mistApproach (+16 more)

### Community 25 - "soundscape"
Cohesion: 0.10
Nodes (24): makeAmbience(), makeEffectNoise(), NIGHT_LEVEL, REGION_MIX, soundscape(), noise(), notes(), tone() (+16 more)

### Community 26 - "chapters.js"
Cohesion: 0.18
Nodes (18): ATLAS_ENTRIES, canAccessMistIsland(), countHeritageSeals(), HERITAGE_SEALS, MIST_SEALS_REQUIRED, MIST_SHRINE_SEAL, mistProgressText(), MVP_BY_PROVINCE (+10 more)

### Community 27 - "ChallengeModal.jsx"
Cohesion: 0.43
Nodes (7): getCardById(), ChallengeModal(), CustomNpcModal(), MatchStage(), ProofreadStage(), TimelineStage(), 2026-12-01 14:36 · T03 — Xây `NpcManager.jsx` sinh NPC từ Registry & hỗ trợ NPC tùy chỉnh

### Community 28 - "orchestrator.ps1"
Cohesion: 0.16
Nodes (15): Cleanup-OrphanPreview(), Clear-BatchFiles(), Finalize-Batch(), First-Line(), Get-NextBatch(), Get-WorkspaceStamp(), Mark-TasksDone(), Notify() (+7 more)

### Community 29 - "Archipelago.jsx"
Cohesion: 0.28
Nodes (15): beamBetween(), box(), DRUM_SOCKETS, makeBambooHill(), makeEastHeadland(), makeLandmarks(), makeMarketLandings(), makeShipwreck() (+7 more)

### Community 30 - "useHarborProgress.js"
Cohesion: 0.19
Nodes (23): applyShopAction(), EMPTY_SHOP, sanitizeShop(), SHOP_GROUPS, SHOP_ITEMS, SHOP_NAME, activitiesFrom(), addExpedition() (+15 more)

### Community 31 - "terrain.js"
Cohesion: 0.10
Nodes (29): LABEL_OFFSETS, ARCH_THICKNESS, BOAT_HULL_RADIUS, BOAT_MIN_DEPTH, BRIDGE_META, bridgeAt(), bridgeClearance(), BRIDGES (+21 more)

### Community 32 - "neo4j"
Cohesion: 0.12
Nodes (15): NEO4J_AUTH, interval, retries, test, timeout, name, environment, healthcheck (+7 more)

### Community 33 - "T21 · Chat (logic + dịch vụ): nhắn riêng 1-1, kênh vùng đảo, giới hạn tốc độ, lọc từ, báo cáo"
Cohesion: 0.17
Nodes (11): 1. Hằng số (`online/config.js`), 2. Schema RTDB, 3. Logic thuần, 4. `online/transport/chatService.js`, 5. Ca kiểm thử (`frontend/tests/T21-*.test.mjs`), 6. Ràng buộc, 7. Câu hỏi chờ người dùng (không chặn — đã đặt mặc định), `online/logic/bannedWords.js` (+3 more)

### Community 34 - "BoatRace.jsx"
Cohesion: 0.20
Nodes (12): BOOST_FROM, BOOST_HALF_WIDTH, BOOST_TO, RACE_BOOST, RACE_GATES, RACE_HALF_WIDTH, RACE_MOORING, RACE_REWARD (+4 more)

### Community 35 - "MinimapHud"
Cohesion: 0.83
Nodes (4): buildBaseMapCanvas(), mapCoordinate(), MinimapHud(), drawBackdrop()

### Community 36 - "T22 · Phòng khám phá & đồng bộ vị trí (logic + dịch vụ)"
Cohesion: 0.17
Nodes (11): 1. Hằng số (`online/config.js`), 2. Schema RTDB, 3. Logic thuần, 4. `online/transport/roomService.js`, 5. Ca kiểm thử (`frontend/tests/T22-*.test.mjs`), 6. Ràng buộc, `online/logic/hostElection.js`, `online/logic/interpolation.js` (+3 more)

### Community 37 - "fishing.js"
Cohesion: 0.14
Nodes (17): CHAPTER_BY_ID, countFishingHauls(), FISH, FISHING_DURATION, FISHING_LOOT_BY_ID, fishingCatch(), fishingNeedle(), LOOT (+9 more)

### Community 38 - "puzzleActivity.js"
Cohesion: 0.14
Nodes (20): DRUM_PLAZA, activatePuzzle(), advancePuzzles(), beacon, distanceTo(), DRUM_NOTES, expeditionSurface(), failDrum() (+12 more)

### Community 39 - "cardCatalog.js"
Cohesion: 0.22
Nodes (9): 3. Hiệu năng tải trang, CARD_BY_ID, CARD_CATALOG, DECK_CARD_BY_ID, getCardImage(), getDeckCard(), DECK_CARDS, resolveNpcCardImage() (+1 more)

### Community 40 - "verify-t02-registry.mjs"
Cohesion: 0.18
Nodes (11): NPC_ANCHOR_BY_ID, NPC_ANCHORS, cabins, riverRocks, trees, EXPECTED_ANCHOR_IDS, merged, publicNpcs (+3 more)

### Community 41 - "orchestrator-legacy.ps1"
Cohesion: 0.20
Nodes (8): Clean-StaleArtifacts(), Cleanup-OrphanPreview(), Notify(), Remove-TempFile(), Resolve-ClaudeCmd(), Resolve-CoderCmd(), Resolve-CodexCmd(), Run-Agent()

### Community 42 - "T29 · Hiện diện online/offline/đang chơi nhiều tab + công tắc online"
Cohesion: 0.20
Nodes (9): 1. Hành vi, 2. Schema RTDB, 3. Logic thuần `online/logic/presence.js`, 4. `online/transport/presenceService.js`, 5. Hook `online/hooks/useOnline.js`, 6. Nối vào `/game3d`, 7. Ca kiểm thử (`frontend/tests/T29-*.test.mjs`), 8. Ràng buộc (+1 more)

### Community 43 - "NpcManager.jsx"
Cohesion: 0.20
Nodes (13): appendColoredPart(), buildNpcGeometries(), _euler, finalizeParts(), _mat, NpcManager(), _pos, _quat (+5 more)

### Community 44 - "T32 · Hiển thị người chơi khác trong cảnh 3D (InstancedMesh, nhãn tên, bong bóng chat) + `?debug&bots=N`"
Cohesion: 0.20
Nodes (9): 1. Ngân sách & hiệu năng (bắt buộc), 2. Logic thuần `online/logic/bots.js`, 3. Hook `online/hooks/useRoom.js`, 4. `game/actors/RemotePlayers.jsx`, 5. `game/ui/RemoteLabels.jsx` (DOM, ngoài Canvas), 6. Nối `GameRoute.jsx`, 7. Ca kiểm thử, 8. Ràng buộc (+1 more)

### Community 45 - "Vietverse · Kỹ năng Game 3D"
Cohesion: 0.18
Nodes (10): 1. Vòng lặp cập nhật (`useFrame`), 2. Bộ nhớ & vòng đời, 3. Ngân sách hiển thị, 4. Mã nguồn sẵn có cần dùng lại, 5. Thẩm mỹ, 6. Tự kiểm trước khi bàn giao, Vietverse · Kỹ năng Game 3D, evaluateBridgeY() (+2 more)

### Community 46 - "T33 · Chat đội + chấm đồng đội trên minimap + vào chung phòng với đồng đội"
Cohesion: 0.20
Nodes (9): 1. Schema bổ sung, 2. Thay đổi service, 3. Logic thuần (`online/logic/teams.js` thêm), 4. Nối, 5. Ca kiểm thử (`frontend/tests/T33-*.test.mjs`), 6. Ràng buộc, `chatService` (T21), T33 · Chat đội + chấm đồng đội trên minimap + vào chung phòng với đồng đội (+1 more)

### Community 47 - "TreasureMapModal.jsx"
Cohesion: 0.22
Nodes (13): HERITAGE_CHESTS, MAP_FRAGMENTS, MAP_PICKUPS, TREASURE_BY_ID, TREASURES, paintMap(), paperPieces, projectX() (+5 more)

### Community 48 - "AGENTS.md — Quy Ước Làm Việc Cho AI Agent (Vietverse · Bến Vạn Sắc)"
Cohesion: 0.20
Nodes (9): 0. Phân Vai Agent, 1. Lệnh Chạy & Kiểm Thử Chuẩn, 2. Cấu Trúc Thư Mục `frontend/src/game/`, 3. Quy Tắc Bắt Buộc Cho Mọi Lần Chạy Agent, AGENTS.md — Quy Ước Làm Việc Cho AI Agent (Vietverse · Bến Vạn Sắc), Kiểm thử, Quy tắc định tuyến model Antigravity (Model Routing), Đường dẫn kiểm thử nhanh trên trình duyệt (+1 more)

### Community 49 - "config.js"
Cohesion: 0.18
Nodes (16): FRIEND_CODE_ALPHABET, FRIEND_CODE_LENGTH, FRIEND_CODE_PREFIX, NAME_MAX, NAME_MIN, ONLINE_ROOT, PROFILE_SEARCH_LIMIT, generateFriendCode() (+8 more)

### Community 50 - "terrainHeight"
Cohesion: 0.23
Nodes (15): PlacedSeals(), SwayingReeds(), applyRamp(), clamp(), islandPlateau(), isOnBridge(), isWading(), smax() (+7 more)

### Community 51 - "QA / Tester · Vietverse Bến Vạn Sắc"
Cohesion: 0.33
Nodes (5): Công cụ kiểm thử (không cài thư viện mới), Giới hạn chung, MODE: VERIFY (sau khi Builder bàn giao HANDOFF.md), MODE: WRITE-TESTS (trước khi Builder code), QA / Tester · Vietverse Bến Vạn Sắc

### Community 52 - "Reviewer / Auditor · Vietverse Bến Vạn Sắc"
Cohesion: 0.33
Nodes (5): Danh mục kiểm tra, Mức độ, Phạm vi rà, Reviewer / Auditor · Vietverse Bến Vạn Sắc, Đầu ra (in ra màn hình, không ghi file)

### Community 53 - "LOG — Nhật Ký Tiến Độ Mở Rộng Quần Đảo Bến Vạn Sắc (V2)"
Cohesion: 0.17
Nodes (11): 2026-12-01 13:18 · T02 — `cardCatalog.js`, `npcAnchors.js` (12 ô neo) & `npcRegistry.js`, 2026-12-01 15:54 · T07 — Minimap giấy dó mực tàu (`MinimapHud.jsx`), 2026-12-01 16:44 · T07 (hoàn tất Pha 2) — Hoàn thiện Minimap giấy dó mực tàu, La bàn B-Đ-N-T & đồng bộ rào sương, 2026-12-01 17:19 · T08..T10 (hoàn tất Pha 3) — 15 Kho Báu 3D, Radar Rồng Hồng, Bản Đồ Xé Mảnh & 4 Câu Đố Môi Trường, 2026-12-01 18:02 · T11..T13 (hoàn tất Pha 4) — Câu Cá & Chai Thư, Đường Đua Thuyền Hoa Đăng & Sạp Phụ Kiện Rồng Hồng, 2026-12-01 18:54 · T16 (Pha 6) — Hệ Thống Âm Thanh V2 Theo 5 Vùng, 17 Sự Kiện & Bảng Chỉnh Âm Lượng, 2026-12-01 19:06 · T18 (Pha 7) — Tài Liệu Thiết Kế Kiến Trúc Online (`docs/ONLINE_DESIGN.md`), 2026-12-01 · 20:54 (UTC+7) · Tổng kiểm tra A–Z & Deploy Demo (+3 more)

### Community 54 - "T20 · Kết bạn: tìm theo tên/mã, lời mời, danh bạ + trạng thái, chặn, chuyển bạn cũ"
Cohesion: 0.22
Nodes (8): 1. Schema RTDB, 2. Logic thuần `online/logic/friends.js`, 3. `online/transport/friendsService.js`, 4. Hook `online/hooks/useFriends.js`, 5. UI `components/online/FriendsPanel.jsx` + `components/online/online.css`, 6. Ca kiểm thử (`frontend/tests/T20-*.test.mjs`), 7. Ràng buộc, T20 · Kết bạn: tìm theo tên/mã, lời mời, danh bạ + trạng thái, chặn, chuyển bạn cũ

### Community 55 - "architect.md"
Cohesion: 0.33
Nodes (5): Giới hạn, Kết thúc, Nguồn thiết kế, Tiết kiệm token: tra graph trước, Việc của bạn

### Community 56 - "builder.md"
Cohesion: 0.33
Nodes (5): Kết thúc lô: ghi đè `HANDOFF.md`, Quy tắc, Tiết kiệm token: tra graph trước, Tự kiểm, Đầu vào

### Community 57 - "agy.md"
Cohesion: 0.40
Nodes (4): BƯỚC A — Kiểm tra tổng quan toàn bộ Phần trong `BATCH_PLAN.md`, BƯỚC B — Build & Playtest thực tế cả Phần, BƯỚC C — Chốt sổ cả Phần, Push Git & Deploy (chỉ chạy khi Bước A & B PASS), NẾU FAIL (sau tối đa 2 lần tự sửa vẫn lỗi)

### Community 62 - "T23 · Lập đội: tạo/mời/nhận/rời, đội trưởng chuyển giao, tối đa 4 người, bảng Đội trong game"
Cohesion: 0.22
Nodes (8): 1. Hằng số (`online/config.js`), 2. Schema RTDB, 3. Logic thuần `online/logic/teams.js`, 4. `online/transport/teamService.js`, 5. Hook & UI, 6. Ca kiểm thử (`frontend/tests/T23-*.test.mjs`), 7. Ràng buộc, T23 · Lập đội: tạo/mời/nhận/rời, đội trưởng chuyển giao, tối đa 4 người, bảng Đội trong game

### Community 63 - "T34 · Minigame mẫu: Đố Vui Thẻ Bài thời gian thực (8 câu sinh từ `DECK_CARDS`)"
Cohesion: 0.22
Nodes (8): 1. Hằng số & logic thuần — `online/logic/quiz.js`, 2. Schema RTDB, 3. `online/transport/matchService.js` (thêm), 4. UI — `frontend/src/components/online/QuizGame.jsx`, 5. Ca kiểm thử (`frontend/tests/T34-*.test.mjs`), 6. Ràng buộc, 7. Câu hỏi chờ người dùng (không chặn), T34 · Minigame mẫu: Đố Vui Thẻ Bài thời gian thực (8 câu sinh từ `DECK_CARDS`)

### Community 64 - "T31 · Giao diện chat trong `/game3d` (kênh Vùng / Bạn bè, báo cáo, chặn)"
Cohesion: 0.25
Nodes (7): 1. Hành vi, 2. Logic thuần `online/logic/chatView.js`, 3. Hook `online/hooks/useChat.js`, 4. UI `components/online/ChatPanel.jsx`, 5. Ca kiểm thử (`frontend/tests/T31-*.test.mjs`), 6. Ràng buộc, T31 · Giao diện chat trong `/game3d` (kênh Vùng / Bạn bè, báo cáo, chặn)

### Community 65 - "npcRegistry.js"
Cohesion: 0.21
Nodes (14): DEFAULT_APPEARANCE, DEFAULT_NPC_BY_ID, DEFAULT_NPCS, fetchHarborNpcs(), getDefaultNpcs(), mergeNpcRecords(), normalizeDialogue(), normalizeNpcRecord() (+6 more)

### Community 66 - "bridgeDeckHeight"
Cohesion: 0.38
Nodes (7): makeBridges(), beam(), point(), bridgeDeckHeight(), clearLine(), routeTo(), pick()

### Community 67 - "Brief · Online T19–T27 theo phương án 0 đồng (người dùng chốt 2026-12-02)"
Cohesion: 0.33
Nodes (5): Brief · Online T19–T27 theo phương án 0 đồng (người dùng chốt 2026-12-02), Ràng buộc cứng, Thay thế cho các phần cần máy chủ, Việc của Architect, Yêu cầu kiến trúc

### Community 70 - "T19-online-core-profile.test.mjs"
Cohesion: 0.12
Nodes (16): __dirname, SRC_DIR, __dirname, loadConfig(), loadFriendCode(), loadMemoryStore(), loadNames(), loadTransport() (+8 more)

### Community 71 - "FriendsPanel.jsx"
Cohesion: 0.20
Nodes (13): ACTION_LABEL, ERROR_TEXT, errorText(), FriendsPanel(), ProfileFriendsSection(), StatusDot(), TABS, EMPTY_STATE (+5 more)

### Community 72 - "T29-presence-gate.test.mjs"
Cohesion: 0.33
Nodes (5): __dirname, loadConfig(), loadMemoryStore(), loadTransport(), REPO_ROOT

### Community 73 - "colorPart"
Cohesion: 0.25
Nodes (16): colorPart(), finishParts(), makePlaza(), BoatRace(), makeBoostTracks(), makeGate(), makeBamboo(), makeCargoSkiff() (+8 more)

### Community 74 - "T18 · Thiết kế online cho Bến Vạn Sắc"
Cohesion: 0.12
Nodes (15): Chat, thử thách đội và kết quả, Chi phí và giới hạn, Dữ liệu, danh tính và quyền truy cập, Hiện trạng và điểm tích hợp, Lớp giao tiếp thay được, Phòng, vị trí và đồ họa, Phương án 0 đồng (đã duyệt 02/12/2026), Ràng buộc (+7 more)

### Community 75 - "memoryStore.js"
Cohesion: 0.28
Nodes (10): applyQuery(), compareKeys(), compareValues(), createMemoryBackend(), isObj(), isSv(), normalize(), rank() (+2 more)

### Community 76 - "MemoryInk.jsx"
Cohesion: 0.60
Nodes (4): Mark(), MemoryInk(), rubbings, rubbingTexture()

### Community 77 - "useOnline.js"
Cohesion: 0.17
Nodes (13): ONLINE_ENABLED_KEY, lookSignature(), OFF, readStored(), useOnline(), hasOfflineParam(), LABELS, onlineGate() (+5 more)

### Community 78 - "friends.js"
Cohesion: 0.29
Nodes (9): friendAction(), has(), MAX_PENDING_SENT, pickLegacyFriends(), STATUS_RANK, asMap(), createFriendsService(), DEFAULT_DISPLAY_NAME (+1 more)

### Community 79 - "index.js"
Cohesion: 0.22
Nodes (8): Bảng thay thế, DEFAULT_ONLINE_CONFIG, paths, summarizePresence(), createFirebaseOnline(), createOnline(), pickRemoteConfig(), createPresenceService()

### Community 80 - "T27 · Hoàn thiện & an toàn online: rà rules toàn bộ nhánh `online/`, kiểm tĩnh rules, bảng kiểm thử 3 tài khoản, đo hiệu năng 8 người"
Cohesion: 0.20
Nodes (9): 1. Kiểm tĩnh rules — `scripts/check-rules.mjs` (tạo mới), 2. Rà & sửa `database.rules.json`, 3. `firebase.json`, 4. `docs/ONLINE_TEST_CHECKLIST.md` (tạo mới) — bảng kiểm thử 3 tài khoản, 5. Playtest — `scripts/playtest-harbor.mjs`, 6. Ca kiểm thử (`frontend/tests/T27-*.test.mjs`), 7. Ràng buộc, 8. Câu hỏi chờ người dùng (không chặn task — ảnh hưởng việc deploy) (+1 more)

### Community 81 - "Vietverse · Kỹ năng Web"
Cohesion: 0.33
Nodes (5): 1. Đồng bộ dữ liệu (Firebase Auth + RTDB/Firestore), 2. SEO & truy cập, 4. Thẩm mỹ & cấu trúc, 5. Tự kiểm trước khi bàn giao, Vietverse · Kỹ năng Web

### Community 82 - "T24 · Hai thử thách hợp tác: Thắp 3 Trụ Đèn Đá cùng lúc (3 người) và Rương Đồng Tâm (2 người)"
Cohesion: 0.22
Nodes (8): 1. Định nghĩa thử thách (`online/logic/coop.js`), 2. Schema RTDB, 3. `online/transport/coopService.js`, 4. Thưởng vào ví hiện có — `useHarborProgress.js`, 5. Cảnh 3D & tương tác, 6. Ca kiểm thử (`frontend/tests/T24-*.test.mjs`), 7. Câu hỏi chờ người dùng (không chặn — đã đặt mặc định), T24 · Hai thử thách hợp tác: Thắp 3 Trụ Đèn Đá cùng lúc (3 người) và Rương Đồng Tâm (2 người)

### Community 83 - "T35 · Minigame Ghép Thẻ đối kháng 2 người — **ĐANG CHỜ NGƯỜI DÙNG CHỐT LUẬT** (`[~]`)"
Cohesion: 0.22
Nodes (8): 1. Luật đề xuất "Lật cặp", 2. Logic thuần — `online/logic/cardDuel.js`, 3. Schema RTDB & rules, 4. Service & UI, 5. Ca kiểm thử (`frontend/tests/T35-*.test.mjs`), 6. Ràng buộc, 7. Câu hỏi chờ người dùng (CHẶN task — trả lời xong Architect mở `[ ]`), T35 · Minigame Ghép Thẻ đối kháng 2 người — **ĐANG CHỜ NGƯỜI DÙNG CHỐT LUẬT** (`[~]`)

### Community 85 - "T26 · Minigame Đua Thuyền Hoa Đăng nhiều người (10 cổng, 45 s, tốc độ công bằng)"
Cohesion: 0.29
Nodes (6): 1. Logic thuần — `online/logic/raceMatch.js`, 2. Dữ liệu & rules, 5. Ca kiểm thử (`frontend/tests/T26-*.test.mjs`), 6. Ràng buộc, 7. Câu hỏi chờ người dùng (không chặn — đã đặt mặc định), T26 · Minigame Đua Thuyền Hoa Đăng nhiều người (10 cổng, 45 s, tốc độ công bằng)

## Knowledge Gaps
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `GameRoute.jsx`, `GlbTravelers.jsx`, `Adventure.jsx`, `LivingWorld.jsx`, `Voyage.jsx`, `surface`, `soundscape`, `chapters.js`, `ChallengeModal.jsx`, `Archipelago.jsx`, `useHarborProgress.js`, `terrain.js`, `BoatRace.jsx`, `fishing.js`, `puzzleActivity.js`, `NpcManager.jsx`, `TreasureMapModal.jsx`, `FriendsPanel.jsx`, `MemoryInk.jsx`, `useOnline.js`?**
  _High betweenness centrality (0.129) - this node is a cross-community bridge._
- **Are the 5 inferred relationships involving `terrainHeight()` (e.g. with `4. Mã nguồn sẵn có cần dùng lại` and `2026-12-01 15:00 · T04 — Bộ máy địa hình đảo 5 vùng `terrain.js` & cầu nối `ground.js``) actually correct?**
  _`terrainHeight()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Should `ground.js` be split into smaller, more focused modules?**
  _Cohesion score 0.12333333333333334 - nodes in this community are weakly interconnected._
- **Why does `terrainHeight()` connect `terrainHeight` to `ground.js`, `bridgeDeckHeight`, `MinimapHud`, `puzzleActivity.js`, `colorPart`, `Vietverse · Kỹ năng Game 3D`, `TreasureMapModal.jsx`, `LivingWorld.jsx`, `Voyage.jsx`, `surface`, `LOG — Nhật Ký Tiến Độ Mở Rộng Quần Đảo Bến Vạn Sắc (V2)`, `verify-t04-terrain.mjs`, `soundscape`, `Archipelago.jsx`, `terrain.js`?**
  _High betweenness centrality (0.034) - this node is a cross-community bridge._
- **Are the 4 inferred relationships involving `Voyage()` (e.g. with `3. Nối vào cảnh — `Voyage.jsx`, `BoatRace.jsx`` and `4. UI — `frontend/src/components/online/RaceMatchHud.jsx``) actually correct?**
  _`Voyage()` has 4 INFERRED edges - model-reasoned connections that need verification._
- **Should `react` be split into smaller, more focused modules?**
  _Cohesion score 0.06429548563611491 - nodes in this community are weakly interconnected._
- **Why does `useHarborProgress()` connect `useHarborProgress.js` to `GameRoute.jsx`, `T19 · Lớp giao tiếp online (store + transport) và hồ sơ công khai + mã bạn`, `T18 · Thiết kế online cho Bến Vạn Sắc`, `T24 · Hai thử thách hợp tác: Thắp 3 Trụ Đèn Đá cùng lúc (3 người) và Rương Đồng Tâm (2 người)`, `chapters.js`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._