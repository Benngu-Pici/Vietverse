# Vietverse · Quần Đảo Bến Vạn Sắc — Kế Hoạch Mở Rộng Thế Giới Mở 3D

> **Tài liệu thiết kế & lộ trình triển khai (V2 — Open-World Expansion · Đã chốt thống nhất)**  
> **Nền tảng kỹ thuật:** React 18 + Vite 5.4.21 + React Three Fiber (`8.18.0`) + Three (`0.170.0`) + Drei (`9.122.0`) + Web Audio + Firebase RTDB/Firestore  
> **Mục tiêu cốt lõi:** Biến `/game3d` từ một khúc sông nhỏ mang tính trình diễn thành **một thế giới mở cỡ vừa sống động (~140m × 140m)** có **truy tìm kho báu 3D, giải đố môi trường, hoạt động ngoài trời, cốt truyện 4 hồi giàu cao trào, kiến trúc NPC mở rộng dễ dàng** và **độ nhận diện thương hiệu Vietverse sâu sắc**.  
> **Ngân sách hiệu năng cứng:** **< 90 draw calls** (đo trực tiếp bằng `?debug`), mượt **60 FPS** trên desktop & tối ưu mobile.

---

## 1. Chẩn đoán thực trạng Giai đoạn 1–4 & Lý do cần lột xác

| Hiện tại (Bến Vạn Sắc V1) | Vấn đề khiến trải nghiệm còn đơn điệu | Hướng nâng cấp (Quần Đảo Bến Vạn Sắc V2) |
|---|---|---|
| Bản đồ 1 khúc sông thẳng `54m × 36m`, 1 cầu phẳng | Nhìn hết bản đồ trong 5 giây; không có cảm giác đi lạc, khám phá hay địa hình cao–thấp | Mở rộng thành **Quần đảo 5 vùng địa hình** (`~140m × 140m`) có đồi bậc thang, vịnh san hô, chợ nổi, đảo hải đăng và đảo sương mù |
| Chèo thuyền bị kẹt phía đông cầu thấp | Thuyền chỉ chèo được một đoạn ngắn, thiếu mục đích | Thay bằng **Cầu Vòm Gỗ cao** để chèo thuyền **chui gầm cầu đi khắp quần đảo**, cập nhiều bến đảo & săn kho báu ngoài khơi |
| Gameplay chính là *gặp NPC → mở modal → trả lời câu hỏi* | Cảm giác như ứng dụng đố vui đặt trên nền 3D thay vì chơi game trong thế giới 3D | Đưa **70% tương tác ra trực tiếp trong không gian 3D**: đào rương, soi đèn kích hoạt trụ đá, lần theo đom đóm, câu cá/vớt chai thư, đua hoa đăng |
| Chỉ có 3 NPC cố định trong code | Khó tự thêm NPC mới sau này | Xây **NPC & Quest Registry chuẩn JSON/Firebase** + **12 ô neo NPC sẵn trên bản đồ** để người dùng tự thêm NPC mới chỉ bằng data |
| Thương hiệu Vietverse mới xuất hiện ở bảng hiệu & thẻ PNG | Chưa tạo được biểu tượng thị giác khó quên ở trung tâm thế giới | Xây **Quảng Trường Trống Đồng Vietverse**, **7 Mảnh Ấn Bản Sắc** gắn trực tiếp với bộ bài thật (`the1–the7`), **Hộ Chiếu Nhà Thám Hiểm** và **Tiệm Phụ Kiện Rồng Hồng** |

---

## 2. Bản đồ Thế Giới Mở: Quần Đảo Bến Vạn Sắc (`140m × 140m`)

Bố cục hình vòng cung hướng tâm — đứng ở bất kỳ đâu cũng nhìn thấy một cột mốc hấp dẫn ở chân trời (*"landmark-driven exploration"* kiểu *A Short Hike* & *Zelda: Wind Waker*):

```text
                      [2. ĐỒI TRÚC & CỔ THÀNH BẮC]
                   (Bậc đá, rừng trúc, cổng thành cổ,
                    đài quan sát & câu đố 3 trụ đèn)
                                  │
                         Cầu Đá & Lối Mòn
                                  │
 [5. ĐẢO SƯƠNG MÙ] ◄── Biển ── [1. LÀNG BẾN VẠN SẮC] ── Cầu Vòm Cao ──► [3. VỊNH SAN HÔ &
 (Mở khi thắp Hải              (Quảng trường Trống Đồng,                  ĐẢO HẢI ĐĂNG ĐÔNG]
  Đăng Đông VÀ đặt             Xưởng In Vietverse, Bến Thuyền,          (Đảo đá, tháp hải đăng,
  đủ 4 Mảnh Ấn)                Tiệm Phụ Kiện, Bảng Nhiệm Vụ)             xác thuyền gỗ, rương cát)
                                  │
                         Kênh Lạch & Xuồng Nan
                                  │
                       [4. CHỢ NỔI & RỪNG TRÀM NAM]
                   (Cầu sàn gỗ, ghe hoa quả, mê cung lau sậy,
                    điểm câu cá hiếm & đường đua Hoa Đăng)
```

### Chi tiết 5 vùng sinh cảnh & mã vùng dịch chuyển (`?debug&tp=<ten-vung>`)

1. **Làng Bến Vạn Sắc — mã `lang` (Trung tâm · `x: -18..18, z: -18..18`):**
   - **Quảng Trường Trống Đồng Vietverse** lát đá chạm hoa văn trống đồng Đông Sơn ở giữa làng — trung tâm hồi sinh thế giới (có 7 hốc gắn **Mảnh Ấn Bản Sắc** phát sáng dần).
   - **Xưởng In Bản Sắc · Vietverse** (giữ & nâng cấp từ V1) + **Cầu Vòm Gỗ cao** đủ gầm cho thuyền nan chui qua tự do.
   - **Sạp Phụ Kiện & Bảng Tin Làng** (đổi Xu lấy nón/áo/đèn lồng/phụ kiện cho Rồng Hồng).
   - **3 ô neo NPC mở rộng:** `village_plaza`, `village_press`, `village_pier`.

2. **Đồi Trúc & Cổ Thành Bắc — mã `doi-truc` (`z: -22..-62`):**
   - Địa hình **cao dần 3 tầng bậc thang** (`y = 0.7m → 2.4m → 4.5m`) có lối bậc đá leo lên đỉnh **Đài Vọng Cảnh** ngắm toàn cảnh quần đảo.
   - Rừng trúc xanh lay động trong gió, cổng thành rêu phong kiểu Hoàng Thành, **3 Trụ Đèn Đá Cổ** cần soi Đèn Lồng Ký Ức đúng thứ tự niên đại (`1010 → 1054 → 2010`) để mở hầm kho báu.
   - **3 ô neo NPC mở rộng:** `hill_gate`, `hill_bamboo`, `hill_lookout`.

3. **Vịnh San Hô & Đảo Hải Đăng Đông — mã `hai-dang` (`x: 24..64`):**
   - Tách biệt bởi vịnh nước ngọc trong vắt (nhìn thấy san hô & cá bơi bên dưới) — người chơi **chèo thuyền nan** sang đảo hoặc lội qua doi cát cạn.
   - **Tháp Hải Đăng Đông** trên mỏm đá (cần tìm 2 mảnh kính/dầu đèn quanh vịnh để thắp sáng), **Xác Thuyền Gỗ Cổ** giấu mảnh bản đồ kho báu, bãi cát vàng có **Gò Cát Lấp Lánh** để đào rương.
   - **2 ô neo NPC mở rộng:** `east_cove`, `east_lighthouse`.

4. **Chợ Nổi & Rừng Tràm Nam — mã `cho-noi` (`z: 22..60`):**
   - Hệ thống **cầu sàn gỗ thấp** nối các cù lao nhỏ giữa rừng tràm & lau sậy; nhiều **ghe hàng đầy sắc màu** neo đậu nhấp nhô theo sóng.
   - **Bến Câu Cá & Vớt Chai Thư**, **Cổng Xuất Phát Đường Đua Hoa Đăng** trên mặt nước, và cụm **Đom Đóm Dẫn Đường** vào ban đêm.
   - **3 ô neo NPC mở rộng:** `south_market`, `south_flowerboat`, `south_fishing`.

5. **Đảo Sương Mù · Miếu Cổ Rồng Lạc Hồng — mã `dao-suong-mu` (`x: -30..-62, z: -10..20`):**
   - Hòn đảo bí ẩn phủ màn **Sương Lãng Quên** phía tây.
   - **Điều kiện mở khóa duy nhất (đã chốt):** Người chơi phải **thắp sáng Hải Đăng Đông VÀ đặt đủ 4 Mảnh Ấn tại Quảng Trường Trống Đồng**. Khi thỏa cả 2 điều kiện, tia sáng từ Hải Đăng Đông quét ngang vịnh làm Sương Lãng Quên dạt ra, lộ bến cập & lối đá dẫn vào Miếu Cổ chứa **Đại Kho Báu Rồng Lạc Hồng** (Mảnh Ấn 7).
   - **1 ô neo NPC mở rộng:** `mist_shrine`.

---

## 3. Bảng Ánh Xạ 7 Mảnh Ấn Bản Sắc ↔ 7 Lá Bài Vietverse (`the1`–`the7`)

Mỗi Mảnh Ấn khi mang về đặt tại **Quảng Trường Trống Đồng** (hoặc dập triện tại **Xưởng In Vietverse**) sẽ mở khóa vĩnh viễn đúng 1 lá bài thật của bộ bài Vietverse:

| Mảnh Ấn | Lá bài thật (`public/assets/images/`) | Tên lá bài | Vùng & Nguồn mở khóa chính | Hồi cốt truyện |
|---|---|---|---|---|
| **Mảnh Ấn 1** | `the1.png` | **Trống đồng Đông Sơn** | Câu đố **Trống Đồng Cộng Hưởng** tại Quảng Trường Trống Đồng (`lang`) | Hồi 1–2 |
| **Mảnh Ấn 2** | `the2.png` | **Áo dài & Nón lá** | **Đại Rương Di Sản #1** — đào Gò Cát Lấp Lánh theo **Mảnh Bản Đồ Cổ #1** tại Bãi Cát / Bến Làng (`lang`) | Hồi 2 |
| **Mảnh Ấn 3** | `the3.png` | **Văn Miếu Quốc Tử Giám** | Câu đố **3 Trụ Đèn Đá Cổ** (`1010 → 1054 → 2010`) hoặc hoàn tất trạm **An Nhiên** tại Đồi Trúc & Cổ Thành Bắc (`doi-truc`) | Hồi 2 |
| **Mảnh Ấn 4** | `the4.png` | **Nghệ thuật Hát Bội** | Mở **Rương Khóa Cổ Ngữ** ban đêm tại Vịnh San Hô hoặc hoàn tất trạm **Hải An** tại Đảo Hải Đăng Đông (`hai-dang`) | Hồi 2 |
| **Mảnh Ấn 5** | `the5.png` | **Múa rối nước** | Hoàn thành **Đường Đua Hoa Đăng** / đuổi **Đom Đóm Dẫn Đường** hoặc hoàn tất trạm **Minh Khang** tại Chợ Nổi Nam (`cho-noi`) | Hồi 2 |
| **Mảnh Ấn 6** | `the6.png` | **Chùa Một Cột** | **Đại Rương Di Sản #2** trên đỉnh **Đài Vọng Cảnh** (`doi-truc`), mở sau khi ghép **Mảnh Bản Đồ Cổ #2 & #3** (từ Xác Thuyền Cổ & Chai Thư) | Hồi 2–3 |
| **Mảnh Ấn 7** | `the7.png` | **Phố cổ Hội An** | **Đại Kho Báu Rồng Lạc Hồng** tại Miếu Cổ trên **Đảo Sương Mù** (`dao-suong-mu`) — mở sau khi thắp Hải Đăng Đông **VÀ** đặt đủ 4/7 Mảnh Ấn | Hồi 3–4 (Cao trào) |

> **Chống kẹt tiến trình:** Trước khi mở Đảo Sương Mù có tới **6 nguồn Mảnh Ấn độc lập** (Mảnh 1–6) trải đều ở 4 vùng mở, nên người chơi có thể đạt điều kiện **4 Mảnh Ấn + Hải Đăng Đông** theo bất kỳ thứ tự khám phá nào, sau đó tiếp tục thu thập trọn bộ `7/7`.

---

## 4. Hệ thống Lối Chơi & Thử Thách Mở Rộng (Chơi trực tiếp trong 3D)

### 4.1. Hệ thống Truy Tìm Kho Báu 3D (*Treasure Hunt*)
- **15 Kho Báu & Cổ Vật Ẩn** rải khắp 5 vùng với **4 dạng tìm kiếm khác nhau**:
  1. **Gò Cát / Đất Xới (Đào bằng phím `F`):** Có ánh cát lấp lánh nhẹ; nhân vật làm hoạt ảnh cúi đào tung đất → bật lên **Rương Gỗ Sơn Mài**.
  2. **Rương Khóa Cổ Ngữ (Mở bằng Đèn Lồng Ban Đêm):** Ban ngày chỉ thấy phiến đá khắc mờ; ban đêm đưa Đèn Lồng Ký Ức tới gần mới hiện ổ khóa son để mở.
  3. **Bản Đồ Kho Báu Xé Mảnh (3 Mảnh Bản Đồ Cổ):** Nhặt từ chai thư trôi sông / xác thuyền → ghép thành **bản vẽ tay mực tàu** chỉ vị trí các **Đại Rương Di Sản** (tự đối chiếu địa hình 3D để tìm).
  4. **Đuổi Theo Đom Đóm Dẫn Đường (Ban đêm):** Chạm cụm đom đóm đặc biệt → chúng bay lượn qua cầu/rừng trúc/bãi đá dẫn thẳng tới rương ẩn nếu bám kịp.
- **Radar Cảm Ứng Rồng Hồng (*Hot / Cold Companion AI*):**
  - Khi cách kho báu chưa mở dưới `12m` (nâng cấp tối đa `18m`), **Rồng Hồng tự bay vút hướng về kho báu**, phát tiếng kêu báo nhịp (`play('radar')`), vẫy đuôi nhanh dần và tỏa vòng sáng hồng ấm (càng gần càng dồn dập).

### 4.2. Các Câu Đố Môi Trường 3D (*Environmental Puzzles*)
1. **Trống Đồng Cộng Hưởng (`lang`):** Gõ vào các mặt trống đồng theo nhịp gợi ý của Rồng Hồng → nhận **Mảnh Ấn 1 (`the1.png`)**.
2. **Thắp Đèn 3 Trụ Đá Cổ (`doi-truc`):** Dùng Đèn Lồng thắp sáng 3 trụ đá theo đúng thứ tự niên đại (`1010 → 1054 → 2010`) để mở cổng kho báu → nhận **Mảnh Ấn 3 (`the3.png`)**.
3. **Thắp Sáng Hải Đăng Đông (`hai-dang`):** Tìm 2 món vật phẩm (Thấu kính pha lê ở xác thuyền + Bình dầu tràm ở bãi đá vịnh) mang lên đỉnh Tháp Hải Đăng để bật luồng sáng quét ngang vịnh — thỏa 1/2 điều kiện mở khóa **Đảo Sương Mù**.

### 4.3. Hoạt Động Ngoài Trời Thư Giãn & Chơi Lại
1. **Câu Cá & Vớt Chai Thư (Tại cầu gỗ, chòi câu & trên thuyền):**
   - Nhấn `F` thả cần câu / vợt → phao nhấp nhô trên mặt nước GLSL → canh nhịp 1 nút bấm kéo lên.
   - Bắt **8 loài cá Việt Nam**, vớt **Chai Thư Ký Ức** (chứa mảnh bản đồ & dữ kiện lịch sử ngắn) và **Đồ Gốm Cổ** đổi Xu.
2. **Đường Đua Thuyền Hoa Đăng (45 giây — Chợ Nổi Nam):**
   - Chèo thuyền nan lách qua **10 Cổng Hoa Đăng** nổi trên sông, ăn luồng nước xiết để phá kỷ lục cá nhân, nhận Xu, Huy hiệu **Tay Chèo Bến Vạn Sắc** và mở khóa **Mảnh Ấn 5**.
3. **Sạp Phụ Kiện Bến Vạn Sắc (Làng Trung Tâm):**
   - Dùng Xu mua ngay trong thế giới 3D: áo ngũ thân sắc sơn mài, nón quai thao, đèn lồng cá chép/hoa sen, **phụ kiện cho Rồng Hồng** (nón lá mini đội sừng, khăn đỏ son thêu chỉ vàng, vòng ngọc cổ) và nâng cấp tốc độ thuyền / tầm Radar Rồng.

---

## 5. Cốt Truyện 4 Hồi: *"Bí Ẩn 7 Mảnh Ấn & Cơn Sương Lãng Quên"*

- **Hồi 1 — Tiếng Gọi Bến Vạn Sắc:** Sương Lãng Quên đánh vỡ **Đại Ấn Trống Đồng Vietverse** thành **7 Mảnh Ấn Bản Sắc** văng khắp 5 vùng đảo. Hải Đăng Đông tắt sáng, Đảo Sương Mù bị phong tỏa, Rồng Hồng phai sắc vảy.
- **Hồi 2 — Phiêu Lưu Quần Đảo & Săn Kho Báu:** Người chơi tự do leo Đồi Trúc, chèo thuyền chui Cầu Vòm sang Đảo Hải Đăng, xuống Chợ Nổi câu cá, săn 15 kho báu, giải đố môi trường và gặp các Người Giữ Chuyện (3 NPC gốc + mọi NPC thêm mới sau này) để thu thập Mảnh Ấn 1–6.
- **Hồi 3 — Ánh Sáng Hải Đăng Xua Sương Mù:** Thắp sáng **Hải Đăng Đông** **VÀ** đặt đủ **4 Mảnh Ấn** vào Quảng Trường Trống Đồng → luồng sáng Hải Đăng quét tan màn Sương Lãng Quên phía tây, mở bến cập **Đảo Sương Mù**.
- **Hồi 4 — Nghi Thức Khai Ấn Rồng Lạc Hồng:** Vào Miếu Cổ nhận **Mảnh Ấn 7 (`the7.png`)** → mang về Xưởng In & Quảng Trường Trống Đồng thực hiện **Nghi Thức Khai Ấn** → kích hoạt **Lễ Hội Hoa Đăng Toàn Quần Đảo**, nhận danh hiệu **"Sứ Giả Bản Sắc Vietverse"** & **Hộ Chiếu Nhà Thám Hiểm PNG**.

---

## 6. Kiến Trúc NPC Mở Rộng Dễ Dàng (Cho NPC Tạo Thêm Sau)

1. **12 Ô Neo NPC Chuẩn Hóa (`content/npcAnchors.js`):**
   - 12 tọa độ phẳng, không va chạm, đặt rải đều khắp 5 vùng (`village_*`, `hill_*`, `east_*`, `south_*`, `mist_shrine`), có sẵn góc xoay mặt & nhãn vị trí.
2. **NPC Registry chuẩn JSON + đồng bộ Firebase RTDB (`content/npcRegistry.js` + `harborNpcs/`):**
   ```json
   {
     "id": "hue-minh-thu",
     "name": "Minh Thư",
     "role": "Người giữ nhã nhạc Cố đô",
     "provinceName": "TP Huế",
     "anchorId": "hill_gate",
     "appearance": { "coat": "#5b3256", "accent": "#e8cfa0", "hat": "non", "prop": "scroll" },
     "dialogue": ["Chào bạn...", "Bạn có biết..."],
     "challengeType": "proofread | match | timeline | quiz | treasure_clue",
     "challengeData": {},
     "reward": { "coins": 20, "exp": 40, "sealId": null, "cardImage": "/assets/images/the2.png" }
   }
   ```
3. **Sinh NPC Tự Động (`actors/NpcManager.jsx`):** Đọc danh sách gộp (3 NPC mặc định + mọi NPC bổ sung từ JSON/RTDB `harborNpcs/`), tự gắn vào đúng `anchorId`, tự có hoạt ảnh thở/vẫy chào, dấu nhiệm vụ, thoại & phần thưởng mà **không cần sửa code 3D**.

---

## 7. Nhận Diện Thương Hiệu VIETVERSE & Công Cụ Đo Lường `?debug`

### 7.1. Điểm chạm thương hiệu (chuẩn Sơn Mài & Giấy Dó, không neon)
- **Quảng Trường Trống Đồng Vietverse** khắc hoa văn trống đồng Đông Sơn ngay trung tâm đảo chính + **Xưởng In Bản Sắc · Vietverse** + cờ phướn lụa đỏ son chữ **V**.
- **7 Lá Bài Bản Sắc thật (`the1.png`–`the7.png`)** gắn với 7 Mảnh Ấn, liên kết 2 chiều tới `/explore` và `/ar`.
- **Hộ Chiếu Nhà Thám Hiểm Vietverse (`1080×1350` PNG):** Xuất ảnh lưu niệm mang tên người chơi, tiến độ `X/15` rương, `X/7` lá bài, bộ cá, kỷ lục đua thuyền, triện đỏ son & wordmark **VIETVERSE**.
- **Rồng Hồng Vietverse** làm radar sống, gợi ý Socratic, đội được phụ kiện riêng.
- **Ví Xu/EXP & Trang phục đồng bộ 1 tài khoản** qua Firebase RTDB `players/{uid}` với `/profile`.

### 7.2. Chế độ đo hiệu năng & kiểm thử nhanh (`?debug`)
- Khi truy cập `/game3d?debug`:
  - Hiện bảng nổi nhỏ gọn góc trên giữa: **FPS tức thời / trung bình**, **Draw Calls (`gl.info.render.calls`)**, **Triangles**, tọa độ `(x, y, z)` và tên vùng hiện tại.
  - Tô màu cảnh báo đỏ nếu `draw calls >= 90` (**ngân sách cứng: luôn `< 90 draw calls`** ở mọi vùng đảo).
- Khi truy cập `/game3d?debug&tp=<ten-vung>` (hoặc bấm nút dịch chuyển nhanh ngay trong thanh `?debug`):
  - Dịch chuyển tức thời nhân vật (và đưa thuyền gần bến) tới 1 trong 5 vùng: `lang`, `doi-truc`, `hai-dang`, `cho-noi`, `dao-suong-mu` để đo FPS/draw calls và test từng vùng trong vài giây.

---

## 8. Thứ Tự Triển Khai Chuẩn (Khớp 1-1 với `TASKS.md`)

1. **Pha 1 — Nền tảng đo lường & NPC Mở Rộng:** Chế độ `?debug` (FPS, draw calls `< 90`, `?debug&tp=...`) + `npcAnchors.js` (12 ô neo) + `npcRegistry.js` + `NpcManager.jsx` (chuyển 3 NPC gốc sang data-driven, sẵn sàng đọc thêm từ `harborNpcs/`).
2. **Pha 2 — Thế Giới Mở V2 (`140m × 140m`) & Minimap:** `terrain.js` 5 vùng đảo + **Cầu Vòm Gỗ cao** cho thuyền chui qua tự do + kiến trúc 5 vùng (`Archipelago.jsx`, Quảng Trường Trống Đồng, Đồi Trúc, Tháp Hải Đăng, Chợ Nổi, Đảo Sương Mù) + `MinimapHud.jsx` mực tàu.
3. **Pha 3 — Kho Báu 3D, Radar Rồng Hồng & Đố Môi Trường:** 15 kho báu 3D (`Treasures.jsx`), hoạt ảnh đào/mở rương, Radar Rồng Hồng (*hot/cold*), 3 Mảnh Bản Đồ vẽ tay, câu đố 3 Trụ Đèn Đá, Trống Đồng Cộng Hưởng, Thắp Sáng Hải Đăng Đông & Đom Đóm Dẫn Đường.
4. **Pha 4 — Hoạt Động Ngoài Trời & Sạp Phụ Kiện:** Câu Cá & Vớt Chai Thư (`FishingBar.jsx`, 8 loài cá), Đường Đua Thuyền Hoa Đăng 45s, Sạp Phụ Kiện Làng (`ShopModal.jsx`, mua đồ cho nhân vật & phụ kiện cho Rồng Hồng).
5. **Pha 5 — 7 Mảnh Ấn, Đảo Sương Mù, Hộ Chiếu & Lễ Hội:** Hệ thống 7 Mảnh Ấn ↔ `the1–the7`, cơ chế mở khóa Đảo Sương Mù (*Hải Đăng Đông + 4 Mảnh Ấn*), Miếu Cổ lấy Mảnh Ấn 7, Lễ Hội Hoa Đăng toàn quần đảo & **Hộ Chiếu Nhà Thám Hiểm Vietverse (PNG)**.
