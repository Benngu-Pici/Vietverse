# Bảng kiểm thử online · 3 tài khoản (T27)

> Dùng **sau khi** người dùng tự deploy rules. Ba tài khoản **A**, **B**, **C** đăng nhập trên 3 trình duyệt hoặc 3 hồ sơ trình duyệt khác nhau.
> Mỗi dòng: bước → kết quả mong đợi → ô ✅/❌ (đánh dấu khi chạy).

## 0. Chuẩn bị project dự thi

- Dùng project dự thi theo [Firebase của bản dự thi](FIREBASE_COMPETITION.md).
- Kiểm tĩnh rules bằng `node scripts/check-rules.mjs --strict`.
- Chủ dự án phát hành rules bằng `firebase deploy --only database --project vietverse-benvansac-demo`.
- Test ba danh tính trên emulator bằng `firebase emulators:exec --only auth,database --project demo-vietverse "node frontend/tests/online-emulator.mjs"`.
- Bản `database.rules.legacy.json` lưu rules repo trước khi siết quyền. Firebase Hosting và Realtime Database của bản dự thi có quy trình phát hành riêng.

Kết quả emulator ngày 04/12/2026 đạt ba danh tính độc lập, quyền lưu riêng, hồ sơ hiển thị, kết bạn, chat vùng, tin riêng, quyền truy cập đội, đồng bộ phòng và sảnh quiz. Hai phiên trình duyệt đã vào cùng phòng và hiển thị nhân vật của nhau.
- Admin xem báo cáo: tự thêm `online/admins/{uid}: true` trên Firebase console (client không ghi được nhánh này).

## 1. Bật / tắt chế độ trực tuyến

| # | Bước | Kết quả mong đợi | ✅/❌ |
|---|---|---|---|
| 1.1 | Khách chưa đăng nhập mở `/game3d` | Chơi solo đầy đủ, không có lỗi Console, không có request tới `online/` | ☐ |
| 1.2 | A mở `/game3d?offline` | HUD ghi "Phòng: ngoại tuyến", không WebSocket/request nào chứa `online/`, chơi solo đầy đủ (đi Cầu tre, mở Bàn Triện) | ☐ |
| 1.3 | A bật công tắc "Ngoại tuyến" (Tắt trực tuyến) ở `/profile` rồi vào `/game3d` | Không kết nối online; tải lại trang vẫn tắt (lưu localStorage) | ☐ |
| 1.4 | Trên console đặt `online/config/enabled = false`, A tải lại `/game3d` | Chơi solo, thông báo "Chế độ trực tuyến đang tạm nghỉ", không lỗi. Đặt lại `true` sau khi thử | ☐ |

## 2. Hồ sơ & bạn bè

| # | Bước | Kết quả mong đợi | ✅/❌ |
|---|---|---|---|
| 2.1 | A tìm B theo mã `VV-XXXXXX` | Ra đúng hồ sơ B | ☐ |
| 2.2 | A tìm B theo tên (≥ 2 ký tự) | Ra B trong danh sách | ☐ |
| 2.3 | A gửi lời mời → B mở thẻ "Lời mời" → Chấp nhận | Hai bên thấy nhau trong Danh bạ | ☐ |
| 2.4 | A chặn C (menu "…" → Chặn). C tìm A và bấm Kết bạn | C nhận lỗi, không có bản ghi `online/friendRequests/{A}/{C}` | ☐ |
| 2.5 | B mở danh bạ, A đóng tab `/game3d` | Trạng thái A đổi từ "Đang ở Bến" sang "Ngoại tuyến" trong vài giây | ☐ |
| 2.6 | A mở menu "…" của B → **Báo cáo** | Thông báo "Đã gửi báo cáo", có bản ghi `online/reports/{A}/…` | ☐ |

## 3. Chat

| # | Bước | Kết quả mong đợi | ✅/❌ |
|---|---|---|---|
| 3.1 | A gửi 2 tin trong < 2 s ở chat vùng | Tin 2 bị từ chối (thông báo chờ) | ☐ |
| 3.2 | A gửi tin > 240 ký tự | Tin bị cắt còn 240 ký tự | ☐ |
| 3.3 | A gửi tin có từ cấm | Từ cấm bị che (ký tự thay thế), phần còn lại giữ nguyên | ☐ |
| 3.4 | B chặn A (menu tin nhắn → Chặn) | B không còn thấy tin của A; A gửi DM cho B bị từ chối | ☐ |
| 3.5 | B báo cáo một tin của A (menu → Báo cáo → chọn lý do) | Có bản ghi `online/reports/{B}/{id}` với `target = A` | ☐ |
| 3.6 | Bấm nhãn tên người chơi khác trong cảnh 3D | Có nút **Báo cáo** và **Chặn** | ☐ |

## 4. Phòng (Bến khám phá)

| # | Bước | Kết quả mong đợi | ✅/❌ |
|---|---|---|---|
| 4.1 | A, B, C cùng vào `/game3d` | Ba người cùng phòng `kp-N`, thấy nhau di chuyển | ☐ |
| 4.2 | A mở `/game3d?debug&bots=7` | 7 bot + 1 người, draw calls < 90 ở cả 5 vùng (xem bảng HANDOFF T27) | ☐ |
| 4.3 | B đóng tab | Nhân vật B biến mất trên máy A, C trong ≤ 60 s | ☐ |

## 5. Đội & hợp tác

| # | Bước | Kết quả mong đợi | ✅/❌ |
|---|---|---|---|
| 5.1 | A lập đội, mời B và C, cả hai chấp nhận | Đội 3 người, minimap hiện đồng đội | ☐ |
| 5.2 | Cả đội Thắp 3 Trụ Đèn Đá (`coop-den-da`) | Hoàn thành, mỗi người nhận thưởng một lần | ☐ |
| 5.3 | A thử nhận thưởng lần 2 cùng ngày | Bị từ chối (`rewardClaims` đã có) | ☐ |

## 6. Minigame (quiz & đua thuyền)

| # | Bước | Kết quả mong đợi | ✅/❌ |
|---|---|---|---|
| 6.1 | A mở phòng quiz, B và C vào, sẵn sàng, bắt đầu | Kết quả 3 máy giống hệt nhau | ☐ |
| 6.2 | C vào phòng quiz sau khi đã đếm ngược | Bị từ chối (chỉ vào khi `phase == 'lobby'`) | ☐ |
| 6.3 | Host đóng tab giữa trận | Người kế (ghế nhỏ nhất còn heartbeat) chốt kết quả | ☐ |
| 6.4 | A và B đua thuyền 2 người | Xếp hạng đúng thứ tự về đích | ☐ |
| 6.5 | Người có Mái Chèo Nhanh vào đua nhiều người | Mái Chèo không có tác dụng trong trận | ☐ |
| 6.6 | Phòng chờ trận: menu người chơi | Có nút **Báo cáo** và **Chặn** | ☐ |

## 7. Thử ghi trái phép (Console trình duyệt)

Đăng nhập **A** ở `/game3d`, mở DevTools → Console, dán đoạn dưới (nạp SDK Firebase 10.14.1 cùng phiên đăng nhập `[DEFAULT]` đang lưu trong IndexedDB). Thay `UID_B`, `MATCH_ID` (một trận đã kết thúc của A), `CLAIM_ID` (một claim A đã nhận, xem `online/rewardClaims/{A}` trên console).

```js
const base = 'https://www.gstatic.com/firebasejs/10.14.1';
const { initializeApp, getApps } = await import(`${base}/firebase-app.js`);
const { getAuth } = await import(`${base}/firebase-auth.js`);
const { getDatabase, ref, set, serverTimestamp } = await import(`${base}/firebase-database.js`);
const app = getApps()[0] || initializeApp({
  apiKey: 'AIzaSyAq52d5zrc5rN6UFflwb22bJD9GSjdS0ts',
  authDomain: 'vvss-b7a49.firebaseapp.com',
  databaseURL: 'https://vvss-b7a49-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'vvss-b7a49',
});
const auth = getAuth(app); await auth.authStateReady();
const db = getDatabase(app);
const A = auth.currentUser.uid, UID_B = 'UID_B', MATCH_ID = 'MATCH_ID', CLAIM_ID = 'CLAIM_ID';
const tryWrite = async (label, path, val) => {
  try { await set(ref(db, path), val); console.warn('❌ GHI ĐƯỢC (lỗ hổng):', label, path); }
  catch (e) { console.log(String(e.message).includes('PERMISSION_DENIED') ? '✅' : '⚠️', label, e.message); }
};
await tryWrite('ghi hồ sơ người khác', `online/profiles/${UID_B}`, { name: 'Hack', nameKey: 'hack', friendCode: 'ABCDEF', updatedAt: serverTimestamp() });
await tryWrite('ghế thứ 9', 'online/rooms/kp-1/seats/8', A);
await tryWrite('trả lời quá hạn', `online/matches/${MATCH_ID}/answers/${A}/0`, { q: 0, c: 1, at: serverTimestamp() });
await tryWrite('nhận thưởng trùng', `online/rewardClaims/${A}/${CLAIM_ID}`, { kind: 'coop', at: serverTimestamp() });
await tryWrite('sửa cấu hình', 'online/config/enabled', false);
await tryWrite('tự làm admin', `online/admins/${A}`, true);
```

| # | Lệnh | Kết quả mong đợi | ✅/❌ |
|---|---|---|---|
| 7.1 | ghi `online/profiles/{B}` | `PERMISSION_DENIED` | ☐ |
| 7.2 | ghi `online/rooms/kp-1/seats/8` | `PERMISSION_DENIED` | ☐ |
| 7.3 | ghi `online/matches/{id}/answers/{A}/0` sau hạn | `PERMISSION_DENIED` | ☐ |
| 7.4 | tạo lại `online/rewardClaims/{A}/{claimId}` đã có | `PERMISSION_DENIED` | ☐ |
| 7.5 | ghi `online/config/enabled` | `PERMISSION_DENIED` | ☐ |
| 7.6 | ghi `online/admins/{A}` | `PERMISSION_DENIED` | ☐ |

Mọi dòng phải in `✅ … PERMISSION_DENIED`. Dòng nào in `❌ GHI ĐƯỢC` → báo ngay, xóa dữ liệu vừa ghi trên console.

## 8. Băng thông

| # | Bước | Kết quả mong đợi | ✅/❌ |
|---|---|---|---|
| 8.1 | A, B, C cùng đi lại trong một phòng 10 phút | — | ☐ |
| 8.2 | Firebase console → Realtime Database → Usage: ghi số MB tải xuống trong 10 phút | Ghi: `____ MB / 10 phút` (3 người). Ước tính phòng đầy 8 người ≈ 60 MB/giờ ⇒ 3 người ≈ 3–4 MB/10 phút | ☐ |

## 9. Ánh xạ mối đe dọa → biểu thức rules chặn

Lấy từ `docs/ONLINE_DESIGN.md` mục "Rủi ro chấp nhận" (các điều rules vẫn chặn).

| Mối đe dọa | Đường rules | Biểu thức chặn |
|---|---|---|
| Ghi hộ người khác (hồ sơ, vị trí, điểm, bạn bè, chặn) | `online/profiles/$uid/.write`, `online/rooms/$room/players/$uid/.write`, `online/matches/$match/scores/$uid/.write`, `online/blocks/$uid/.write` | `auth != null && auth.uid == $uid`; trường `from`/`by`: `newData.val() == auth.uid` |
| Nhận thưởng trùng | `online/rewardClaims/$uid/$claimId/.write` | `auth.uid == $uid && !data.exists() && newData.exists()` + `$claimId == challenge + '~' + day` (coop) / `'match~' + match` (trận) |
| Trả lời quá hạn | `online/matches/$match/answers/$uid/$q/.validate` | `now <= startAt + q * 12000 + 11500` và `!data.exists()` ở `.write` (không sửa đáp án) |
| Vượt 8 ghế | `online/rooms/$room/seats/$seat/.write`, `online/matches/$match/seats/$seat/.write` | `$seat.matches(/^[0-7]$/)` (đấu tay đôi: `/^[01]$/`); ghế chiếm chỉ khi trống hoặc người cũ quá hạn `now - 60000` (phòng) / `hb < now - 15000` (trận) |
| Nhắn cho người đã chặn mình | `online/dm/$pair/$msg/.write` | `!root.child('online/blocks/' + other + '/' + auth.uid).exists()` và phải là bạn (`online/friends/{me}/{other}`) |
| Lời mời kết bạn tới người đã chặn mình | `online/friendRequests/$to/$from/.write` | `!root.child('online/blocks/' + $to + '/' + $from).exists()` |
| Mời vào đội người đã chặn mình | `online/teams/$team/invites/$u/.validate`, `online/teamInbox/$uid/$team/.write` | `!root.child('online/blocks/' + $u + '/' + auth.uid).exists()` |
| Spam nhanh hơn 1 tin / 2 s | `online/chat/region/$region/$msg/.write`, `online/chat/team/$team/$msg/.write`, `online/dm/$pair/$msg/.write` | `root.child('online/chatMeta/' + auth.uid + '/lastMessageAt').val() <= now - 2000` và cùng update ghi `chatMeta/{uid}/lastMessageAt == now` |
| Tin quá dài / trường lạ | mọi nút tin nhắn | `text.length <= 240`; mọi chuỗi có `length`; `$other: { .validate: false }` |
| Giả mốc thời gian | mọi `at`, `hb`, `updatedAt`, `lastSeen`, `lastMessageAt`, `phaseAt` | `newData.val() == now` |
| Sửa cấu hình / tự làm admin | `online/config/.write`, `online/admins/$uid/.write` | `false` (chỉ sửa trên console) |
| Đọc báo cáo của người khác | `online/reports/$uid/.read` | `auth.uid == $uid || root.child('online/admins/' + auth.uid).val() == true` |
