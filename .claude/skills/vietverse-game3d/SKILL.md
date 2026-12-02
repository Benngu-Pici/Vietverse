---
name: vietverse-game3d
description: Quy tắc viết code GAME 3D cho Vietverse /game3d (React Three Fiber 8.18 + three 0.170). Dùng khi task có `Skill: game` hoặc sửa file trong frontend/src/game/ (world/, actors/, audio/, controls/, progress/, ui/ của game). Ưu tiên vòng lặp cập nhật, quản lý bộ nhớ GPU/CPU và ngân sách draw call.
---

# Vietverse · Kỹ năng Game 3D

Tư duy game: **mỗi khung hình là ngân sách**. Ưu tiên vòng lặp cập nhật ổn định, không cấp phát trong vòng lặp, và trả lại mọi tài nguyên GPU khi rời cảnh. Không mang tư duy web (đồng bộ dữ liệu, SEO) vào đây.

## 1. Vòng lặp cập nhật (`useFrame`)
- Không `setState` mỗi khung hình. Trạng thái thay đổi liên tục (vị trí, góc, thời gian) giữ trong `useRef`; chỉ đẩy ra React khi giá trị *thật sự đổi bậc* (vào vùng mới, nhặt được vật phẩm…), có ngưỡng/throttle.
- Không cấp phát trong `useFrame`: không `new THREE.Vector3()`, không tạo mảng/object/closure mới. Tạo sẵn ở module hoặc `useMemo` rồi tái sử dụng (`.set()`, `.copy()`).
- Mọi chuyển động nhân với `delta` và kẹp `delta` (ví dụ `Math.min(delta, 0.05)`) để không phụ thuộc FPS và không "nhảy" khi tab quay lại.
- Logic thuần (va chạm, địa hình, luật câu đố, chấm điểm đua thuyền, tiến trình) đặt ở file `.js` không import React/three-fiber, để QA chạy **mô phỏng headless** bằng `node --test`. Component chỉ đọc kết quả.

## 2. Bộ nhớ & vòng đời
- Geometry/material/texture/render target tự tạo phải `dispose()` khi unmount (cleanup của `useEffect` hoặc `useMemo` + effect). Tài nguyên dùng chung thì đếm tham chiếu, không dispose sớm.
- Gỡ mọi listener (`window`, `document`, Firebase `onValue`), `setInterval`, `requestAnimationFrame`, `AudioContext` khi rời `/game3d`. Ra/vào `/game3d` nhiều lần không được tăng số context/listener.
- Không giữ tham chiếu tới object three trong state toàn cục hay localStorage.

## 3. Ngân sách hiển thị
- V2: `gl.info.render.calls < 90` tại cả 5 điểm `?debug&tp=` (`lang`, `doi-truc`, `hai-dang`, `cho-noi`, `dao-suong-mu`); V1 không vượt 118.
- Nhiều vật giống nhau → `InstancedMesh`; khối tĩnh khác nhau → `mergeGeometries` gộp theo vật liệu. Dùng chung material, hạn chế vật liệu trong suốt và bóng đổ động.
- GLB < 2 MB, ảnh texture nén (WebP/KTX2), kích thước lũy thừa 2 khi lặp.
- Báo số đo (FPS / draw calls / tam giác + vị trí) trong HANDOFF để QA đối chiếu.

## 4. Mã nguồn sẵn có cần dùng lại
- Địa hình & va chạm: `world/terrain.js` (`terrainHeight`, `walkable`, `canRow`, `regionAt`, `landingFor`); `world/ground.js` giữ export V1 — không xóa.
- NPC: `content/npcAnchors.js`, `content/npcRegistry.js`, `actors/NpcManager.jsx` — thêm NPC bằng dữ liệu, không viết cứng.
- Tiến trình: `progress/useHarborProgress.js` (localStorage + RTDB `players/{uid}`) — thêm trường mới có giá trị mặc định, tương thích dữ liệu cũ.
- Âm thanh: `audio/useHarborSound.js` + `soundscape.js` — không phát tiếng trước tương tác đầu tiên.
- Đo lường: `ui/DebugOverlay.jsx` (`?debug`).

## 5. Thẩm mỹ
Bảng màu Sơn Mài & Giấy Dó trong `frontend/src/styles/tokens.css`; không neon vàng/cam gắt. UI trong game nằm ở `game.css`.

## 6. Tự kiểm trước khi bàn giao
1. `node --test frontend/tests/` xanh (gồm test QA đã viết cho task).
2. `npm --prefix frontend run build` 0 lỗi.
3. Tự rà: không cấp phát trong `useFrame`, có `dispose`/cleanup, không tăng draw call.
