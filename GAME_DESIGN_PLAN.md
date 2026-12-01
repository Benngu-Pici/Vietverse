# Vietverse · Bến Vạn Sắc

**Đề án dựng mới game 3D trong bản demo React + Vite · Đã duyệt · Triển khai Giai đoạn 1**

**Trải nghiệm cần đạt trong phút đầu:** Người chơi đứng trên cầu tre. Dưới khe ván nhìn thấy cá bơi qua một vệt nắng. Rồng hồng ngoi lên cạnh chiếc nón lá, ngậm một lá bài còn trắng. Bên kia cầu, người giữ bến đang chờ ai đó giúp viết dòng đầu tiên. Người chơi được cầm lái ngay từ cảnh này.

## 1. Điểm tích hợp đã kiểm tra

| Thành phần trong bản demo | Quyết định đề xuất |
|---|---|
| `frontend/src/App.jsx`, React Router 6.30.6 | Tạo route lazy `/game3d` cho từng bản chạy thử. Khi nghiệm thu, đưa người chơi từ `/minigame` vào hành trình mới, chuyển tiếp tham số tỉnh từ Explore. `/play`, `/create` và mục cộng đồng tiếp tục phục vụ map do người dùng tạo. |
| `frontend/src/adventure/` | Hiện có mẫu Three.js điều khiển trực tiếp, nội dung, tủ đồ và tiến trình localStorage. Dựng mới hệ cảnh, camera, nhân vật và điều khiển trong `src/game/`. Dùng các khóa dữ liệu, liên kết và ca chơi thử cũ làm mốc tương thích. |
| `frontend/src/pages/ExplorePage.jsx`, `LibraryPage.jsx`, `utils/vvLearn.js` | Sách, hồ sơ địa phương và link đến minigame là ba điểm vào. Mỗi thử thách mang ID địa phương và mục đọc để đi hai chiều. |
| `frontend/src/pages/ProfilePage.jsx`, `config/firebase.js` | Firebase Auth xác định người chơi. Realtime Database đang có `players/{uid}` với xu, EXP và `adventureLook`. Firestore phục vụ nội dung Explore. Dùng chung dữ liệu ngoại hình cho phòng thử đồ và nhân vật trong cảnh. |
| `backend/app.py`, `AI_CHAT_ENDPOINT` | Có dịch vụ chat. Cần bổ sung luồng hỏi rồng có xác thực, hạn mức theo nhiệm vụ và ngữ cảnh bài đọc. |
| Blender MCP | Phép đọc scene không kết nối được với add-on tại `127.0.0.1:9876`. Khi dựng asset, kiểm tra lại bằng thao tác đọc scene sau khi mở Blender và bật **Connect to MCP server**. Hình học procedural đủ cho cảnh chơi thử đầu tiên. |

### Thư viện

| Gói | Hành động ở giai đoạn 1 | Vai trò |
|---|---|---|
| `three` | Đã khóa 0.170.0 ở GĐ1 để thỏa phụ thuộc ^0.170.0 của stats-gl và dùng một bản Three | Renderer WebGL, hình học, vật liệu, shader và instancing |
| `@react-three/fiber` | Đã khóa 8.18.0 cho React 18.3.1 | Một Canvas, một vòng cập nhật cảnh và vòng đời tài nguyên theo route |
| `@react-three/drei` | Đã khóa 9.122.0, kiểm tra cây phụ thuộc bằng npm ls | Html cho thoại nổi và useGLTF cho model |

Giữ nền React 18, Vite 5.4.21 và Firebase 10.14.1 của demo. Sau khi cài, kiểm tra cây phụ thuộc chỉ có một bản React và Three đang được dùng, rồi kiểm tra cả dev và production build. Âm thanh dùng Web Audio, joystick dùng Pointer Events. [Hướng dẫn tương thích của React Three Fiber](https://r3f.docs.pmnd.rs/getting-started/installation) · [Metadata của Drei 9.122.0](https://registry.npmjs.org/@react-three/drei/9.122.0)

### Bố cục mã nguồn đề xuất

| Đường dẫn bên trong `frontend/` | Trách nhiệm |
|---|---|
| `src/game/GameRoute.jsx` | Vào/thoát game, tải cảnh, xử lý mất WebGL, khôi phục điểm dừng |
| `src/game/world/` | Bến trung tâm, đường nối, địa hình va chạm, vùng tương tác, nạp cảnh lân cận |
| `src/game/actors/` | Nhân vật, rồng, NPC, trạng thái di chuyển và tương tác, bộ phận trang phục dùng chung với Profile |
| `src/game/controls/` | WASD, chuột, joystick và camera bám nhân vật |
| `src/game/render/` | Vật liệu dùng chung, ánh sáng, hiệu ứng hạt và shader nước trong `shaders/` |
| `src/game/audio/` | Âm thanh theo vị trí, chuyển môi trường ngày/đêm, lưu lựa chọn tắt tiếng |
| `src/game/content/` | Liên kết Explore, đồ thị hội thoại, nhiệm vụ, nguồn đáp án, manifest của 36 điểm đến |
| `src/game/progress/` | Túi đồ, hành trình khách, giao tiếp dịch vụ thưởng và hạn mức rồng |
| `src/game/ui/` | HUD, thoại Html, địa đồ, bộ bài, xem vật phẩm và các trạng thái tải/lỗi |
| `public/game/models/`, `public/game/audio/` | GLB và âm thanh tải theo vùng. File Blender gốc nằm ngoài thư mục web được phát hành. |

## 2. Câu chuyện, thương hiệu và vòng chơi

Khi người ta lướt qua lịch sử quá vội và ghép nhầm các chi tiết, **Sương Lãng Quên** trôi về bến. Mực trên bộ bài Bản Sắc Việt phai đi, vảy rồng hồng nhạt dần và ký ức các miền lẫn vào nhau. Bến lúc đầu trầm màu, xưởng in tắt đèn, thuyền vắng. Người chơi giúp Vietverse lần lại từng dấu vết.

Ban ngày, gặp Người giữ chuyện và đối chiếu cảnh vật với tư liệu Explore. Ban đêm, đi sát cầu, bãi cát, đá hay vách nhà và đưa **Đèn Lồng Ký Ức** tới gần để thấy **Dấu Mực Ẩn**. Dấu chỉ hiện trong vùng sáng lúc đêm. Vật tìm thấy cùng đáp án đã xác minh cho phép mang bản khắc về xưởng.

| Tuyến MVP | Thử thách | Thay đổi bền vững ở bến sau khi in bài |
|---|---|---|
| Hà Nội · An Nhiên | Sửa bản thuyết minh Hoàng thành, phân biệt quyết định dời đô năm 1010 với mốc đổi quốc hiệu năm 1054. Soi hoa văn để tìm mảnh ngói cổ. | Xưởng in sáng ấm, thêm đèn lồng đỏ son, vảy rồng lấy lại sắc màu. |
| Đà Nẵng · Hải An | Soi đèn vào nếp gấp của hải đồ năm 1858, dùng lời chú giải đã đọc để khôi phục nét bị mờ. | Một thuyền buồm gỗ cập bến, hải đồ được trải trên bến. |
| TP.HCM · Minh Khang | Tìm ba bưu ảnh Gia Định thất lạc và xếp đúng thứ tự theo các mốc thời gian trong hồ sơ. | Một dãy hoa đăng trôi sáng dịu trên sông. |

**Nghi thức Dập Triện In Bài.** Camera kéo cận bàn gỗ. Người chơi hạ ấn triện Rồng Vàng phủ son. Mực loang trên giấy dó, hình và chữ hiện dần thành lá Bản Sắc Việt. Lá hoàn chỉnh có nút đọc sâu trong Explore và lời mời trải nghiệm AR. Khi trở về bến, thế giới phản ánh cả ba thay đổi đã mở, bất kể thứ tự in bài.

**Địa đồ MVP** có 36 lá cho 34 tỉnh thành, Hoàng Sa và Trường Sa. Ba tuyến trên dùng nguyên lời thoại, nhánh, bộ câu hỏi và lời giải của ba NPC trong `exports/maps-npcs.json` (20 nút thoại và 25 câu mỗi NPC), đối chiếu đoạn nguồn trong `exports/explore-provinces.json`. 33 điểm còn lại hiện “Sắp mở — Đọc trước hồ sơ trên Explore” và dẫn tới hồ sơ tương ứng. Phú Quốc là chuyến phụ của An Giang.

**Sơn Mài & Giấy Dó.** HUD, Html của Drei, Địa đồ và Bộ bài đọc trực tiếp token trong `frontend/src/styles/tokens.css`. Đỏ son #8E191B cho triện, giấy #FAF7F0 / #F5EFE4 cho nền, mực #1C1513 cho chữ, đồng cổ lì #9C7A3C cho đường chỉ. Tiêu đề Playfair Display, nội dung Be Vietnam Pro. Điểm sáng ấm thuộc về đèn lồng và hoa đăng. Rồng vàng là hình trên triện và lưng bài. Rồng hồng có bụng kem, sừng xanh, chỏm tóc màu lửa và khăn lam.

## 3. Cảnh, camera và danh mục asset

Mốc nhìn đầu tiên là một khúc sông có bờ cong, cầu gỗ dẫn mắt về xưởng, nắng xiên qua vành nón và một mảng nước đủ rộng để thấy đáy. Dùng hình khối vát cạnh, đỉnh lệch nhẹ, màu đỉnh chuyển giữa đất–cát–cỏ. Vật liệu đặc dùng MeshStandardMaterial, flatShading, roughness 0,85–0,95 và metalness gần 0. Đèn lồng là điểm sáng ấm nhất ban đêm.

**Camera.** Chọn độ chúc 51° tính từ mặt phẳng ngang, FOV dọc 32°, phương vị khoảng 35°. Điều khiển theo hướng màn hình để phím tiến luôn đi lên trong khung hình. Camera bám với độ trễ khoảng 0,18 giây, nội suy theo thời gian khung hình. Khi trò chuyện, dịch tâm tới giữa hai khuôn mặt và kéo gần 12% trong 0,4 giây. Khi đóng thoại, trả zoom và quyền điều khiển. Trên màn hình dọc, giữ NPC và nhân vật trong vùng an toàn phía trên joystick.

| Model / prop | Cách dựng | Mục tiêu và chuyển động |
|---|---|---|
| Nhà khám phá nam/nữ | Bộ hình procedural ở GĐ1, sau đó GLB dùng chung rig và ổ gắn phụ kiện | 3–5 nghìn tam giác mỗi dáng. Chibi, hai mắt dưới vành nón, xoay theo hướng đi, bước nhún, ngồi nghỉ, cúi nhặt và đưa thẻ. Profile đổi dáng, áo, khăn, tóc hoặc nón có preview. |
| Vietverse | GLB ưu tiên cao nhất, model procedural dùng cùng tỷ lệ khi thử | 3–5 nghìn tam giác. Sừng chẻ nhánh, má và đuôi có dáng riêng. Bay theo cung lệch khỏi vai người chơi, đáp xuống khi nói, nhìn về manh mối. |
| Người giữ chuyện | Tái dùng rig với đầu, dáng đứng, phục trang và vật cầm riêng | An Nhiên cầm sổ, Hải An có bản đồ gấp, Minh Khang xếp thẻ năm. Chỉ NPC gần máy quay cần hoạt ảnh chi tiết. |
| Xưởng in, nhà gỗ, mái ngói, bàn triện, giá phơi giấy | Bộ kiến trúc mô-đun, GLB cho xưởng chủ đạo | Gỗ lì, mái cong nhẹ, cột có chân đá. Dành chi tiết cho đường viền mái và mặt tiền nhìn từ camera thật. |
| Cầu ván, cọc dây, thuyền gỗ, mái chèo, bến cập | Procedural, một thuyền mẫu có thể xuất GLB | Ván lệch màu theo cụm, dây cong giữa cọc. Thuyền nhấp nhô và nghiêng theo cùng pha sóng dùng cho nước. |
| Cây tán tầng, bụi tre, đá bờ, cỏ, cá | Các cụm procedural dùng InstancedMesh | Màu và tỷ lệ theo instance. Vertex sway mạnh ở ngọn, gốc đứng yên. Cá bơi ở lớp dưới mặt nước. |
| Rương, bản khắc, lá bài, đèn lồng, cờ hội và vật dụng địa phương | Prop nhỏ dùng bảng màu chung, chi tiết đặc trưng theo từng trạm | Bật nắp rương, hiện đường nét khi in bài, đèn lồng đung đưa. Vật tìm kiếm đọc được bằng hình dạng cả khi tắt hiệu ứng sáng. |

Mỗi GLB phát hành **dưới 2 MB** tính cả texture nhúng. Dùng màu đỉnh, vật liệu dùng chung và atlas nhỏ khi cần. Kiểm tra kích thước mét, pivot, tam giác, đường viền, hoạt ảnh và dung lượng trên file xuất thật. Mở lại bằng loader của game, xem ban ngày lẫn ban đêm trước khi nhận asset.

## 4. Thông số dựng thử cho nước và ánh sáng

| Hệ thống | Thiết lập khởi điểm | Cảnh dùng để duyệt |
|---|---|---|
| GLSL mặt nước | Hai lớp sóng theo tọa độ thế giới, biên độ 0,025 và 0,045 m, bước sóng 1,1 và 2,8 m. Ưu tiên height/distance map tính sẵn từ đáy sông và analytical SDF của mép cát, đá, tiết diện cọc. Nội suy độ sâu tại tọa độ thế giới trong một lượt vẽ nước. Nội suy màu cạn #82D8C8 sang sâu #216E78 trong khoảng 0,15–2,5 m, alpha 0,32–0,83. | Cá và sỏi đọc được ở ven bờ. Đi ra sâu thấy chuyển màu liên tục. Đo GPU time trên mobile bằng cùng đường thử qua cọc cầu. |
| Bọt tiếp xúc | Kết hợp chênh lệch độ sâu với bản khoảng cách tới bờ/cọc/đá của từng vùng. Dải bọt ngà rộng 0,08–0,25 m, nhiễu trôi chậm làm đứt nét. Bản khoảng cách giữ được viền quanh cọc thẳng đứng. | Quan sát cùng một cọc cầu lúc gần và xa, ban ngày và khi rọi đèn. |
| Gợn và hạt | Tối đa 8 tâm gợn đang sống. Bước chân lội và mũi thuyền phát sự kiện vị trí, thời điểm, cường độ. Vòng lan 0,8–1,4 m/s, tan sau 1,2–1,8 giây. Bọt nước và bụi chân dùng pool. | Đi bộ từ cát xuống vùng cạn rồi lên cầu. Chỉ bước chạm nước tạo gợn. |
| Ngày | DirectionalLight màu #FFE3B5, độ cao 38°, HemisphereLight trời kem–đất nâu. Một vùng bóng PCFSoftShadowMap quanh người chơi, thử 1024 trên điện thoại và 2048 trên desktop. | Đọc được mắt dưới nón, khe ván và bóng mái trên bờ cát. |
| Đêm | Chuyển màu trời, sương, nước và cường độ đèn trong 2,5 giây. Ánh trăng xiên khoảng 16° tạo bóng dài. PointLight đèn lồng #FFC477 ở hông nhân vật, decay 2, bán kính hữu dụng khoảng 5–7 m. Thử bóng đèn cục bộ ở cấu hình cao. | Đi từ khoảng tối vào cầu, thấy rõ mép ván và vùng sáng chuyển cùng nhân vật. Đom đóm dùng 24–48 instance có pha bay riêng. |
| Âm thanh | Mái chèo, nước vỗ cọc, tiếng giấy, một tiếng triện khi hoàn thành. Crossfade âm nền ngày và đêm. Mở audio sau thao tác đầu tiên, nhớ trạng thái tắt tiếng. | Mỗi tương tác thưởng phát một lần, âm lượng dịu khi mở thoại hoặc chuyển tab. |

## 5. Giao diện và lưu tiến trình

**HUD khi đi tự do** dành hơn 90% diện tích nhìn cho cảnh. Cụm dưới trái chứa nhắc WASD, E, ngày/đêm và âm thanh. Trên điện thoại, joystick trái nhận nhiều mức tốc độ, nút tương tác ở ngón cái phải. Nhả tay, mất focus hoặc mở thoại đều đưa vận tốc về 0. Chuột có thể chọn điểm đi và bấm tương tác khi đến gần. Có nút về trang chính, địa đồ và túi đồ thu gọn. Đo phần diện tích HUD ở cả chiều dọc và ngang.

**Thoại** dùng Html của Drei neo trên đầu người nói, nền giấy dó #FAF7F0, chữ Be Vietnam Pro đủ dấu. Giới hạn hai đến ba dòng mỗi nhịp, có nút đọc tiếp, ngắt dòng tự nhiên. Gần mép viewport thì dời bong bóng vào trong. Nút chạm tối thiểu 44 px, có focus bàn phím, chuyển focus về game sau thoại và tùy chọn giảm chuyển động. Phần giải thích dài xem được trong sổ bài học.

**Xu, EXP và lượt hỏi.** Đề xuất mỗi lần in lá lần đầu nhận 10 xu, 20 EXP và 1 lượt hỏi. Một nhiệm vụ ẩn, chẳng hạn đọc dấu triện dưới đèn rồi tìm đủ ba dấu trên bến, cấp 3 lượt một lần. Chi phí 1 lượt cho một lời gợi ý. Rồng hỏi ngược để người chơi nhận ra bằng chứng, có nút mở đúng đoạn Explore.

Người đăng nhập dùng UID hiện tại. Xu và EXP hiển thị từ số dư chung ở RTDB. Backend xác minh ID token và điều kiện nhiệm vụ, ghi biên nhận theo UID + nhiệm vụ + phiên bản, cộng xu/EXP/lượt trong giao dịch, chống nhận hai lần khi nhấn nhanh hoặc mất mạng. Lượt AI được giữ chỗ trên server trước khi gọi dịch vụ, xác nhận khi có trả lời và hoàn nếu lỗi. Tài khoản khách có sổ tạm trên máy. Khi đăng nhập, đối chiếu thẻ đã nhận trước khi gộp tiến độ. Với save demo cũ, đọc được lịch sử tại máy và cho người chơi nhận diện hành trình cũ, chỉ cấp thưởng ví chung theo biên nhận đã xác minh. Kiểm tra quyền RTDB cùng luồng mua trang phục hiện có trước khi dùng ví chung.

## 6. Bốn giai đoạn thực hiện và duyệt bản chơi

| Giai đoạn | Bản có thể chơi | Tiêu chí nghiệm thu |
|---|---|---|
| **1 · Cảm giác cầm lái** | Cài Fiber và Drei tương thích, mở route /game3d trong app, dựng bờ thử, cầu và nhân vật đội nón. WASD, chuột, joystick, va chạm đơn giản, xoay thân và camera bám. | Trên PC và điện thoại, đi từ bến lên cầu, rẽ và dừng chính xác. Đổi hướng hoặc nhả joystick không trượt. Ra/vào route nhiều lần vẫn chỉ có một Canvas và một bộ điều khiển. Ghi FPS nền. |
| **2 · Một bến có bản sắc** | Hoàn thiện Bến Vạn Sắc, rồng, xưởng in, cây, thuyền, mẫu ba bối cảnh địa phương, trang phục nam/nữ và preview trong Profile. Nhóm instance theo vùng và tải asset theo khoảng cách. | Nhận ra người chơi, rồng và điểm đến ở kích thước điện thoại. Duyệt ảnh toàn cảnh và cận cảnh từ camera chơi. Kiểm tra từng GLB dưới 2 MB, va chạm cầu, đổi trang phục và tải lại. |
| **3 · Nước và đêm** | Shader nước, bọt quanh cọc, gợn sự kiện, chuyển sáng, đèn lồng, đom đóm, bụi chân và âm thanh môi trường. | Chèo qua cọc, lội vào bờ, đổi ngày/đêm giữa chuyển động. Bọt không rời bờ, đèn bám đúng hông. So sánh thời gian khung hình với GĐ2; chốt cấu hình mobile bằng máy thật. |
| **4 · Từ bài đọc đến bộ bài** | Hoàn thiện ba tuyến MVP, Dấu Mực Ẩn, nghi thức dập triện và hồi sinh bến. Hiện đủ 36 mục địa đồ. Hoàn thiện thoại, câu đố, rương, xưởng in, trợ lý có hạn mức, đồng bộ Firebase và link hai chiều Explore. Đưa điểm vào chính sang game đã duyệt. | Chơi hết một lá từ Explore tới Profile thấy đúng xu/EXP. Kiểm thử đáp án ở ba tuyến và đường dẫn Explore ở 33 điểm sắp mở, sai rồi thử lại, đăng nhập lại, hai tab nhận cùng thưởng, mạng rớt khi hỏi AI. Kiểm tra build production và chơi trên desktop/mobile. |

**Đo mục tiêu 60 FPS ở cuối mỗi giai đoạn.** Chạy build production trong phiên trình duyệt sạch, ghi máy/GPU, độ phân giải, DPR và chế độ nguồn. Đo ba lượt 60 giây sau khi tải xong trên laptop GPU tích hợp và điện thoại Android tầm trung, bổ sung iOS Safari cho cảm ứng. Chạy cùng đường từ xưởng qua cầu tới bờ, đổi đêm và mở thoại khi tính năng sẵn sàng. Mục tiêu trung vị khoảng 16,7 ms/khung, p95 dưới 20 ms và ghi riêng số khung quá 33 ms. Đo cả cú khựng khi vào vùng mới. Ngân sách thử ban đầu trên mobile là 100 draw calls và 120 nghìn tam giác nhìn thấy. Nếu vượt, giảm DPR, vùng bóng, mật độ hạt hoặc dùng bản độ sâu nước tính sẵn, rồi đo lại cùng lộ trình.

**Phạm vi đã duyệt.** Bốn giai đoạn trên dành cho thế giới phiêu lưu 3D chính thức. Trình tạo map cộng đồng 3D là một hạng mục riêng có thể tận dụng bộ prop, điểm đặt NPC và định dạng nhiệm vụ sau khi vòng chơi chính được duyệt.

**Bản chơi GĐ3 tại `/game3d`.** Từ cầu tre, đi về bờ xưởng in, men theo mép nước tới chiếc thuyền có mui rồi nhấn E hoặc chạm “Lên thuyền”. Chèo bằng các điều khiển di chuyển và cập sát một trong hai bờ để xuống. Nhấn N hai lần từ nắng sớm để thử Đèn Lồng Ký Ức. Ba hình mực chỉ hiện trong vùng sáng khi đến gần bản dập ngói, hải đồ hoặc bưu ảnh. Nút loa ghi nhớ lựa chọn âm thanh. Có thể đổi dáng nam/nữ, áo và phụ kiện tại `/profile#nhan-vat`.

**Kết quả kiểm thử GĐ3.** Build production và lượt chơi tự động qua ba trạm, thuyền, joystick và bốn lần ra/vào route đều đạt. Trong mẫu 120 khung khi di chuyển, Chrome SwiftShader ở viewport 390 × 844 đạt trung vị 27,8 ms và p95 38,9 ms với bộ đệm 3D thích ứng 273 × 590. Mốc GĐ2 là 33,4 ms và 44,4 ms. Kết quả mô phỏng phản ánh cả thay đổi độ phân giải. Hạng mục nghiệm thu còn mở là đo mục tiêu 60 FPS trên điện thoại thật. GĐ4 sẽ nối các dấu đã soi với tiến trình NPC, Explore và nghi thức in bài.
