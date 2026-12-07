# Triển khai Colyseus (Render) + Firebase cho Vietverse

Kiến trúc tách bạch hai tầng:
- **Firebase (`vietverse-benvansac-demo`)**: Đăng nhập Google Auth, Hosting, hồ sơ, hiện diện (`presence`), bạn bè, chat, đội, tiến trình, bảng xếp hạng & minigame.
- **Colyseus (`game-server/`)**: Phòng khám phá 3D (`kp-1..kp-20`, tối đa 8 người/phòng), đồng bộ vị trí qua WebSocket nhị phân (~10–15 Hz), xác thực Firebase ID Token bằng RS256 JWKS, và **tự động fallback sang Firebase RTDB** nếu server Colyseus tạm thời không phản hồi.

## 1. Chạy thử local

Mở 2 terminal từ thư mục dự án:

```powershell
# Terminal 1: chạy Colyseus server (http://127.0.0.1:2567)
npm run game-server:dev

# Terminal 2: chạy frontend
npm run dev
```

Mở trình duyệt kèm tham số `?colyseus=http://127.0.0.1:2567`:
`http://127.0.0.1:5173/game3d?colyseus=http://127.0.0.1:2567`

## 2. Triển khai `game-server` lên Render (giữ nguyên AI Python)

File [render.yaml](../render.yaml) đã cấu hình sẵn Web Service Node.js tên **`vietverse-colyseus`** ở vùng **Singapore**:
- **Root Directory:** `game-server`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/health`
- **Environment Variables:**
  - `FIREBASE_PROJECT_IDS=vietverse-benvansac-demo,vvss-b7a49`
  - `MAX_ROOMS=10`
  - `MAX_ROOM_SIZE=8`
  - `PATCH_RATE_MS=66`
  - `CORS_ORIGINS=*`

Trên Render Dashboard:
1. Chọn **New + → Blueprint** (hoặc **New Web Service**) trỏ tới repo GitHub và nhánh bạn dùng để deploy.
2. Không cần tải file Firebase Service Account JSON — server tự xác thực chữ ký RS256 của Firebase Auth ID Token qua Google JWKS.
3. Sau khi Render chạy xong, bạn sẽ nhận URL dạng `https://vietverse-colyseus.onrender.com`.

## 3. Cài UptimeRobot giữ Render luôn thức

Tạo một monitor **HTTP(s)** trên UptimeRobot:
- **URL:** `https://vietverse-colyseus.onrender.com/health`
- **Interval:** 5 phút (trả về `200 OK` kèm `{ "ok": true, "service": "vietverse-colyseus", "rooms": ..., "players": ... }`).

## 4. Nối frontend Firebase Hosting vào Colyseus

Chọn **1 trong 2 cách**:
- **Cách 1 (khuyến nghị — build vào frontend):** Thêm dòng sau vào [frontend/.env.competition](../frontend/.env.competition) rồi build & deploy Hosting:
  ```env
  VITE_COLYSEUS_URL=https://vietverse-colyseus.onrender.com
  ```
  ```powershell
  npm --prefix frontend run build:competition
  firebase deploy --only hosting --project vietverse-benvansac-demo
  ```
- **Cách 2 (bật/tắt từ xa không cần rebuild):** Ghi chuỗi URL vào Firebase Realtime Database tại nút `online/config/colyseusUrl`.
- Có thể ép tắt Colyseus bất kỳ lúc nào trên URL bằng `?colyseus=0` để so sánh trực tiếp với Firebase RTDB.
