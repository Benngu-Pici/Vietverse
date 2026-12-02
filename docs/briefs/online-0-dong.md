# Brief · Online T19–T27 theo phương án 0 đồng (người dùng chốt 2026-12-02)

Người dùng đã duyệt làm T19–T27 theo **Cách 1: không tốn thêm tiền**. `docs/ONLINE_DESIGN.md` (T18) vẫn là tài liệu nền, nhưng thay các phần cần máy chủ trả phí như sau.

## Ràng buộc cứng
- Chỉ dùng Firebase gói **Spark** (miễn phí): Auth, Realtime Database, Firestore, Hosting. **Không** Cloud Functions, **không** máy chủ API/Admin SDK, **không** Colyseus, **không** dịch vụ trả phí nào.
- Không cài thư viện npm mới (đã có `firebase 10.14.1`).
- Không deploy Security Rules: rules viết thành file trong repo (`database.rules.json`, `firestore.rules`) để người dùng tự duyệt và deploy.
- Hạn mức Spark: 100 kết nối RTDB đồng thời, 10 GB tải xuống/tháng RTDB, Firestore 50k đọc + 20k ghi/ngày. Thiết kế phải tiết kiệm băng thông.

## Thay thế cho các phần cần máy chủ
| Phần trong T18 | Thay bằng |
|---|---|
| API Admin SDK kiểm quyền ghi | Security Rules kiểm `auth.uid`, cấu trúc dữ liệu, độ dài, khóa theo cặp UID |
| Hiện diện qua dịch vụ tổng hợp | RTDB `onDisconnect` + `.info/connected`, client tự tổng hợp nhiều tab |
| Chat lọc/giới hạn tốc độ phía server | Rules: ≤ 240 ký tự, người gửi = `auth.uid`, cách tin trước ≥ 2 giây (lưu `lastMessageAt`); lọc từ cấm ở client; chat lưu ở RTDB, chỉ giữ/hiển thị N tin gần nhất |
| Colyseus đồng bộ vị trí 10 Hz | RTDB phòng `rooms/{roomId}/players/{uid}`, gửi ~4 Hz và chỉ khi di chuyển, payload gọn (làm tròn tọa độ), client nội suy; phòng tối đa **8** người |
| Máy chủ trọng tài minigame/hợp tác | "Chủ phòng" = người vào sớm nhất (chuyển giao khi rời); rules chặn nhận thưởng trùng theo `challengeId`/`matchId` + UID |

## Yêu cầu kiến trúc
- Toàn bộ phần mạng đi qua **một lớp giao tiếp** (ví dụ `frontend/src/online/transport/`) để sau này thay bằng máy chủ (Colyseus trên Oracle Cloud Always Free) mà không viết lại game.
- Logic thuần (nội suy, giới hạn tốc độ, lọc từ, chọn chủ phòng, chấm điểm quiz) tách ra file `.js` để QA test headless bằng `node --test`.
- Chấp nhận rủi ro gian lận cao hơn (client có quyền nhiều hơn) ở quy mô demo/cuộc thi; ghi rõ trong spec.
- Giữ chơi solo khi offline hoặc khi tắt online; không phá tiến trình `players/{uid}` hiện có.
- Ngân sách draw call V2 < 90 vẫn áp dụng khi có người chơi khác (dùng InstancedMesh/mô hình nhẹ).

## Việc của Architect
1. Thêm vào `docs/ONLINE_DESIGN.md` một mục "Phương án 0 đồng (đã duyệt)" tóm tắt các thay thế trên và ước tính băng thông.
2. Viết lại 9 dòng T19–T27 trong `TASKS.md` theo mẫu mới (Skill / Spec / Phạm vi / Tiêu chí), chuyển `[~]` → `[ ]` cho task làm được ngay. Giữ số T19–T27; task quá lớn thì tách thành nhiều task với số mới tiếp theo (T29, T30…) đặt ngay sau trong cùng Pha.
3. Nếu thứ tự Pha cần đổi để mỗi Pha là một lô hợp lý (2–4 task), tách Pha 7 thành nhiều `## Pha …`.
4. Viết `docs/specs/Txx.md` cho từng task.
5. T28 (thẻ bài) vẫn chờ người dùng, không động tới.
