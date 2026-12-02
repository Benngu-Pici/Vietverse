# T18 · Thiết kế online cho Bến Vạn Sắc

**Ngày 01/12/2026 · Đề xuất chờ duyệt trước T19**

**Đề xuất** dùng Firebase Auth cho danh tính, RTDB cho trạng thái online/offline, Firestore cho dữ liệu xã hội và kết quả đã chốt, Colyseus cho thế giới 3D và các trận chơi. T19–T21 có thể làm trên Firebase, với hàm máy chủ cho các thao tác cần xác thực và phân quyền. Đưa Colyseus vào từ T22 để giữ cả vị trí, đồng hồ trận và luật tính điểm trong cùng một tiến trình có thẩm quyền. Phòng khám phá tối đa **12 người tính cả mình**. Lần thử đầu dùng máy chủ một tiến trình tại Singapore nếu đo mạng từ Việt Nam đạt mục tiêu.

## Hiện trạng và điểm tích hợp

- [Cấu hình Firebase](../frontend/src/config/firebase.js) đã khởi tạo Auth, RTDB tại `asia-southeast1` và Firestore. Kiểm tra vị trí Firestore và gói cước của môi trường thử trước khi lập ngân sách.
- [GameRoute](../frontend/src/game/GameRoute.jsx) điều phối giao diện và vòng đời `/game3d`. [Voyage](../frontend/src/game/world/Voyage.jsx) chạy di chuyển, cập nhật cảnh 3D và thuyền theo khung hình. [Địa hình](../frontend/src/game/world/terrain.js) và [đường đua](../frontend/src/game/content/boatRace.js) có sẵn logic hình học để chia sẻ với máy chủ sau khi kiểm tra các hàm thuần và phiên bản bản đồ.
- [Tiến trình Bến](../frontend/src/game/progress/useHarborProgress.js) đang gộp bản lưu cục bộ với `players/{uid}`, đồng thời cập nhật Xu/EXP bằng giao dịch từ trình duyệt. [Trang hồ sơ](../frontend/src/pages/ProfilePage.jsx) lưu cả email tại đường dẫn này và đọc `friendRequests/{uid}`. [Minigame cũ](../frontend/public/legacy/minigame.html) đọc toàn bộ `players` để đếm hồ sơ. [Trang chơi cũ](../frontend/public/legacy/play.html) còn đọc hồ sơ người khác và ghi dữ liệu bạn bè vào RTDB. Rà cả hai luồng trước khi siết quyền đọc. Thay bộ đếm bằng số tổng hợp từ trạng thái hiện diện và chuyển tra cứu người khác sang hồ sơ công khai.
- Người chơi khách tiếp tục chơi solo. Vào phòng, kết bạn, chat, lập đội và nhận điểm xếp hạng online yêu cầu đăng nhập Firebase. `/game3d` vẫn cho vào solo khi dịch vụ online mất kết nối. `/minigame` giữ đường dẫn và luồng chơi riêng.

## So sánh phương án

| Hạng mục | Firebase RTDB | Cloud Firestore | Máy chủ riêng Colyseus hoặc Socket.IO |
| --- | --- | --- | --- |
| Vị trí trong thế giới 3D | Theo dõi theo phòng và ít công vận hành. Ở 10 Hz, mỗi vị trí gửi tới 11 người còn lại làm tăng băng thông. Muốn kiểm tra di chuyển theo luật game cần thêm máy chủ. | Listener tiện cho trạng thái thay đổi thưa. Vị trí 10 Hz phát sinh lượt ghi tài liệu và lượt đọc cho mỗi listener, kể cả khi phòng chỉ 12 người. | Chạy di chuyển và va chạm trên máy chủ, gửi bản cập nhật gộp theo phòng qua WebSocket. Có thể giảm dữ liệu gửi theo vùng và nhịp thay đổi. Cần theo dõi tải, độ trễ và vòng đời kết nối. |
| Chat chung, chat riêng, chat đội | Phát tin nhanh và dùng được với lịch sử giới hạn. Truy vấn lịch sử, quyền xem và kiểm duyệt cần tổ chức cây dữ liệu và lớp xử lý riêng. | Phân trang theo hội thoại và thời gian, lưu báo cáo và dùng giao dịch cho trạng thái liên quan. Luồng gửi qua hàm máy chủ để kiểm tra chặn, tư cách thành viên và tần suất. | Phát bong bóng và sự kiện tức thời trong phòng. Lịch sử và tin nhắn khi người nhận vắng mặt vẫn cần cơ sở dữ liệu, mã tin nhắn và cơ chế đồng bộ lại. |
| Bạn bè và trạng thái online | Phù hợp cho trạng thái theo kết nối nhờ `onDisconnect`. Danh bạ, mã bạn duy nhất và lời mời hai chiều cần chỉ mục hoặc dữ liệu phi chuẩn hóa. | Hợp với hồ sơ công khai, tra cứu tên/mã và giao dịch chấp nhận lời mời. Dùng RTDB cho ngắt kết nối và nhiều tab. | Biết ai đang trong phòng. Danh bạ, lời mời và trạng thái ngoài game vẫn cần lưu trữ và đồng bộ qua thiết bị. |
| Đội | Cập nhật thành viên theo thời gian thực. Cần xử lý xung đột khi nhiều người cùng nhận lời mời hoặc đổi đội trưởng. | Hợp với danh sách thành viên, lời mời, vai trò và quyền đọc chat đội. | Dùng thành viên đã xác nhận để cấp chỗ theo đội, đồng bộ minimap và kiểm tra hành động hợp tác theo thời gian máy chủ. |
| Minigame và xếp hạng | Có thể làm sảnh đơn giản. Đồng hồ, câu trả lời, thứ tự qua cổng và thưởng cần dịch vụ đáng tin cậy để quyết định. | Hợp để lưu kết quả và bảng xếp hạng. Đọc/ghi tài liệu cho từng bước mô phỏng làm tăng chi phí và độ trễ. | Quản lý sảnh, đếm ngược, lượt chơi và phát kết quả. Lưu kết quả cuối sang Firestore để hiển thị lại sau khi phòng đóng. |

**Vì sao Colyseus.** Colyseus có sẵn phòng, giữ chỗ, đồng bộ trạng thái theo phần thay đổi và kết nối lại. Các tính năng này dùng chung được cho khám phá, thử thách đội, quiz và đua thuyền. Socket.IO phù hợp với luồng sự kiện đơn giản và có phòng broadcast. Với Vietverse, vẫn phải tự làm vòng mô phỏng, snapshot, giữ chỗ và đối soát trạng thái sau khi nối lại. Bảo đảm giao nhận mặc định của Socket.IO là tối đa một lần, nên tin và kết quả bền vững cần lưu riêng và có mã để đối soát. Cả hai phương án tự vận hành đều cần giám sát, TLS, cập nhật máy chủ và quy trình khởi động lại. [Phòng Colyseus](https://docs.colyseus.io/room) · [Giao nhận Socket.IO](https://socket.io/docs/v4/delivery-guarantees) · [Socket.IO nhiều tiến trình](https://socket.io/docs/v4/using-multiple-nodes/)

## Thiết kế đề xuất

### Dữ liệu, danh tính và quyền truy cập

| Nguồn dữ liệu | Nội dung và quyền |
| --- | --- |
| Firebase Auth và RTDB `players/{uid}` | UID là khóa tài khoản. Email, ngoại hình đầy đủ, tiến trình và dữ liệu cũ thuộc hồ sơ riêng. Giữ khả năng đọc và chơi solo với bản lưu hiện có. Kiểm kê các quyền cấp ở đường dẫn cha trước khi khóa quyền đọc hồ sơ riêng. |
| RTDB `presenceConnections/{uid}/{connectionId}` và `presenceSummary/{uid}` | Mỗi tab hoặc thiết bị có một bản ghi riêng. Đăng ký `onDisconnect` trước khi công bố online. Dịch vụ tổng hợp trạng thái online nếu còn kết nối, đang chơi nếu còn ghế hợp lệ trong phòng và offline khi hết cả hai. Chỉ chia sẻ trạng thái tối giản với chính chủ và bạn bè được phép. Số người online hiển thị công khai lấy từ số tổng hợp, không kèm UID. |
| Firestore `publicProfiles`, `friendCodes`, `relationships`, `blocks` | Hồ sơ tra cứu chỉ có tên hiển thị, avatar đã duyệt và mã bạn. Mã được giữ chỗ duy nhất bằng giao dịch. Tra cứu qua API đăng nhập, dùng mã chính xác hoặc tiền tố tên chuẩn hóa với giới hạn kết quả và tốc độ. Lời mời và quan hệ có khóa ổn định theo cặp UID. Chỉ hai bên được xem quan hệ, chỉ chủ danh sách chặn và dịch vụ được xem dữ liệu chặn. |
| Firestore `teams`, `conversations/{id}/messages`, `reports` | Đội và hội thoại có danh sách thành viên do máy chủ cập nhật. Chat vùng gắn với phòng và vùng hiện tại trên máy chủ, chat riêng mở giữa bạn bè, chat đội chỉ cho thành viên. Báo cáo chỉ dành cho người gửi báo cáo và người kiểm duyệt được cấp quyền, tách bằng chứng khỏi lịch sử chat chung. |
| Colyseus và Firestore `matchResults`, `leaderboards`, `rewardLedger` | Colyseus giữ vị trí, thành viên phòng, đồng hồ và trạng thái trận trong RAM. Firestore lưu kết quả đã xác nhận, xếp hạng và biên nhận theo `matchId` hoặc `challengeId` + UID. Chỉ dịch vụ được ghi. Kết quả công khai chỉ gồm trường hiển thị cần thiết. |

API và máy chủ phòng xác thực Firebase ID token qua Admin SDK và suy ra UID từ token. Dùng HTTPS/WSS, kiểm tra origin, kiểm tra lại tài khoản và quyền khi nối lại hoặc token hết hạn, giữ khóa dịch vụ ở môi trường máy chủ. Client đọc đúng phạm vi được cấp. Ban đầu, API thực hiện mọi thao tác ghi quan hệ, đội, tin nhắn, báo cáo và kết quả, đồng thời kiểm tra quyền độc lập vì Admin SDK truy cập bằng IAM. Với Firestore, truy vấn trực tiếp từ client phải thỏa điều kiện của rules cho toàn bộ tập kết quả có thể trả về. [Xác minh ID token](https://firebase.google.com/docs/auth/admin/verify-id-tokens) · [Hiện diện RTDB](https://firebase.google.com/docs/database/web/offline-capabilities) · [Rules và truy vấn Firestore](https://firebase.google.com/docs/firestore/security/rules-query)

Dữ liệu bạn bè cũ cần đối chiếu hai chiều trước khi chuyển. Chỉ nhập quan hệ đã xác nhận và khử trùng lặp theo cặp UID. Kiểm kê lời mời đang chờ, chuyển những bản ghi có chủ sở hữu và nguồn rõ ràng, rồi chuyển luồng đọc/ghi cũ qua cùng API hoặc công bố chỉ đọc trong lúc chuyển. Lưu bản đối chiếu để có thể quay lại nếu sai lệch số lượng.

### Phòng, vị trí và đồ họa

| Loại | Sức chứa đề xuất | Vòng đời |
| --- | --- | --- |
| Phòng khám phá | 12 người, gồm người chơi cục bộ | Một phiên chứa cả 5 đảo. Vùng đảo dùng cho chat và ưu tiên hiển thị. Khi đầy, ghép vào phiên khác. Đội được giữ đủ ghế cùng phòng hoặc báo thiếu chỗ. |
| Đội và thử thách hợp tác | 4 thành viên, thử thách kích hoạt từ 2 hoặc 3 thành viên | Đội có thể tồn tại qua nhiều phiên. Chỉ đồng đội trong cùng phòng mới xuất hiện trên minimap và tham gia tương tác tại chỗ. |
| Quiz / đua Thuyền Hoa Đăng | 2–8 người mỗi trận | Tách khỏi phòng khám phá. Chốt danh sách khi đếm ngược, trả người chơi về sảnh hoặc khám phá khi kết thúc. |
| Ghép thẻ đối kháng | 2 người mỗi trận | Giữ lượt và thời hạn trên máy chủ, gửi riêng thông tin thẻ mà từng người được xem. |

Các mức trên là giới hạn thiết kế của Vietverse. Chốt số phòng chạy đồng thời sau khi đo tải. Colyseus hỗ trợ đặt giới hạn ghế và khóa phòng khi đầy. [Thuộc tính phòng Colyseus](https://docs.colyseus.io/room#maxclients)

1. **Vào phòng.** Xác thực trước khi cấp ghế. Ghế giữ chỗ hết hạn, một UID chỉ điều khiển một nhân vật trong một phòng. Đồng đội dùng chung mã phiên để vào cùng chỗ. Máy chủ lưu `roomId`, `sessionId`, phiên bản bản đồ và điểm xuất hiện hợp lệ của từng người.
2. **Di chuyển.** Client gửi hướng đi/chèo, trạng thái nút và số thứ tự khoảng **10 lần/giây**. Máy chủ mô phỏng mục tiêu **20 bước/giây**, kiểm tra biên, tốc độ và lối vào Đảo Sương Mù theo quyền của từng người. Bản cập nhật vị trí khoảng **10 lần/giây** gồm tọa độ, góc quay, tư thế, trạng thái đi/chèo và tick. Trạng thái thuyền thử trước bằng thuyền riêng theo người chơi, bỏ va chạm giữa người chơi ở bản đầu. Dịch chuyển debug chạy ngoài phòng có xếp hạng.
3. **Hiển thị.** Nhân vật cục bộ phản hồi ngay, sau đó hiệu chỉnh dần theo trạng thái máy chủ. Nhân vật từ xa nội suy qua đệm **150–200 ms**, dừng ngoại suy sau **250 ms** và đặt lại bộ đệm khi đổi phòng hoặc có dịch chuyển hợp lệ. Cập nhật transform qua ref trong vòng render, dùng khoảng hai lô `InstancedMesh` cho thân và điểm nhấn, dùng cùng lô hiển thị đơn giản cho thuyền từ xa hoặc gộp thêm một lô khi cần. Nhãn tên và bong bóng gần camera dùng overlay HTML với giới hạn hiển thị, chấm đồng đội dùng Canvas 2D của minimap. Giải phóng geometry/material tự tạo khi rời cảnh.
4. **Mất mạng.** Giữ ghế tối đa **15 giây**, đưa điều khiển về trạng thái trung tính và xác thực lại khi quay lại. Khi hết hạn, dọn nhân vật và ghế. Phòng khám phá có thể vào lại phiên mới. Trận vẫn chạy theo đồng hồ máy chủ và xử lý rời trận theo luật từng chế độ. Nếu tiến trình máy chủ dừng, hủy trận chưa chốt, giữ kết quả đã lưu và cho vào lại sảnh. [Kết nối lại với Colyseus](https://docs.colyseus.io/room#reconnection)

### Chat, thử thách đội và kết quả

- Chat nhận và hiển thị văn bản thuần, giới hạn đề xuất **240 ký tự**, tối đa **3 tin/5 giây** và **20 tin/phút** mỗi UID. Chuẩn hóa Unicode và lọc từ cơ bản, cung cấp báo cáo, chặn hai chiều cho tương tác trực tiếp và ẩn tin/người bị chặn trong giao diện. Với chat vùng, API kiểm tra tư cách thành viên theo phiên trong thời hạn ngắn do máy chủ cấp, chỉ trả trang tin được phép xem và thu hồi quyền gửi/nhận khi đổi vùng hoặc rời phòng. Lời mời bạn/đội cũng có hạn mức riêng. Giữ lịch sử chat **30 ngày**, bằng chứng kiểm duyệt **90 ngày** làm mốc dự toán để duyệt cùng quy trình xử lý báo cáo.
- Máy chủ xác nhận đồng thời ba người kích hoạt Trụ Đèn Đá trong cửa sổ thời gian chung và hai người mở rương theo vị trí thực. Chụp danh sách người đủ điều kiện tại thời điểm hoàn thành, ghi phần thưởng cho từng người theo quy tắc của thử thách và gửi thông báo sau khi chốt.
- Quiz do máy chủ phát câu hỏi, tính giờ và chấm câu trả lời đầu tiên hợp lệ. Đáp án chỉ công bố sau khi đóng lượt. Đua thuyền tái dùng đường đua 10 cổng và mốc 45 giây, dùng cùng cấu hình tốc độ cho người dự trận, kiểm tra cổng theo thứ tự và thời gian máy chủ. Ghép thẻ kiểm tra lượt, thao tác và thông tin riêng từng bên. Khung chung gồm chờ → đếm ngược → đang chơi → kết quả hoặc hủy.
- Ghi kết quả và biên nhận Xu/EXP trong giao dịch Firestore có khóa ổn định. Thử lại cùng khóa khi có lỗi mạng để tránh cộng hai lần. Để dùng Xu/EXP online chung với Sạp, cần chuyển quyền ghi số dư chung về dịch vụ trước khi cộng thưởng vào đó, kể cả các luồng solo và legacy đang cập nhật từ client. Trong thử nghiệm, biên nhận dùng số dư thưởng online riêng và chỉ hiển thị ở mục online. Cơ chế này giữ cho bảng xếp hạng và phần thưởng online dựa trên kết quả máy chủ trong khi kiểm tra chuyển đổi ví.

## Chi phí và giới hạn

Ước tính USD/tháng, giá tham chiếu ngày 01/12/2026. Chi phí dưới đây là mô hình lập ngân sách, chưa gồm thuế, công vận hành, Hosting hiện có, log, sao lưu, Redis hoặc băng thông liên vùng vượt định mức. Kiểm tra gói cước, hóa đơn và dữ liệu đo được trước pilot trả phí.

- **RTDB.** Spark có 100 kết nối đồng thời, 1 GB lưu trữ và 10 GB tải xuống/tháng. Giá Blaze tham chiếu có 200.000 kết nối/instance, miễn phí 1 GB lưu trữ và 360 MB tải xuống mỗi ngày, sau đó **$5/GB lưu trữ** và **$1/GB tải xuống**. Tải xuống tính cả overhead giao thức và mã hóa. Google công bố mốc khoảng **1.000 ghi/giây/instance** với tải ghi duy trì. Nếu mỗi vị trí là một lần ghi riêng ở 10 Hz, tám phòng đầy dùng khoảng 960 ghi/giây trước khi tính tiến trình và hiện diện. [Giá Firebase](https://firebase.google.com/pricing) · [Giới hạn RTDB](https://firebase.google.com/docs/database/usage/limits) · [Cách tính băng thông](https://firebase.google.com/docs/database/usage/billing)
- **Firestore Standard.** Minh họa với **$0,03/100.000 lượt đọc** và **$0,09/100.000 lượt ghi** ở bậc giá tham chiếu của Google Cloud. Đối chiếu vùng thực tế và bậc giá theo sản lượng trước khi dự báo. Cơ sở dữ liệu đủ điều kiện có 50.000 đọc/ngày, 20.000 ghi/ngày và 1 GiB lưu trữ miễn phí. Ví dụ phần xã hội ở mức 1.000 người dùng/ngày, bình quân 20 lượt đọc và 5 lượt ghi/người/ngày đã tính các lượt đọc của người nhận, có thể nằm trong hạn mức nếu không dùng chung hết với tính năng cũ. Lịch sử dài, báo cáo, xử lý tin nhắn và tác vụ dọn dữ liệu có chi phí riêng. [Đơn giá Firestore](https://cloud.google.com/firestore/pricing) · [Hạn mức và listener Firestore](https://firebase.google.com/docs/firestore/pricing)
- **Colyseus/Socket.IO tự vận hành.** Máy 1 vCPU, 1 GiB RAM có mốc **$6/tháng** với 1.000 GiB truyền tải, máy 1 vCPU, 2 GiB **$12/tháng** và máy 2 vCPU, 2 GiB **$18/tháng**. Dự trù **$6–12/tháng** để thử một tiến trình cộng phí Firebase cho phần xã hội và hàm máy chủ. Mốc **$12–18/tháng** là cấu hình để đo ở quy mô lớn hơn trong bảng, chưa xác nhận sức chứa. Chỉ thêm nhiều tiến trình và Redis nếu đo tải hoặc nhu cầu sẵn sàng yêu cầu. Redis làm nhiệm vụ điều phối phòng giữa các tiến trình. Phòng đang chạy vẫn có chủ sở hữu là một tiến trình. [Giá Droplet](https://www.digitalocean.com/pricing/droplets) · [Vùng Singapore](https://docs.digitalocean.com/platform/regional-availability/) · [Mở rộng Colyseus](https://docs.colyseus.io/scalability)

**Cùng một tải vị trí trong 30 ngày.** Mỗi phòng đầy 12 người, 10 cập nhật/giây/người. Giả sử RTDB tải **220 byte** cho mỗi cập nhật nhận được ở mỗi người khác. Firestore dùng một tài liệu cho mỗi người và tính **11 lượt đọc cho mỗi lượt ghi**. Mô hình dùng bậc giá tham chiếu cố định sau hạn mức mỗi ngày, chưa tính giảm giá theo sản lượng, lượt đọc chính mình, lần vào phòng, tải lại tài liệu, index và egress Firestore. Với WebSocket gộp trạng thái, giả sử **256–512 byte mỗi gói nhận ở mỗi client**, tương đương **2,56–5,12 kB/s/client** trước overhead. Các kích cỡ này là giả định phải đo.

| Kịch bản | RTDB chỉ riêng vị trí, tải xuống và phí Blaze tham chiếu | Firestore chỉ riêng vị trí, lượt đọc/ghi và phí tham chiếu | Colyseus, egress chỉ riêng vị trí và tiền máy |
| --- | --- | --- | --- |
| 1 phòng đầy, 1 giờ/ngày | 31,4 GB · khoảng **$21** | 142,6 triệu đọc, 13,0 triệu ghi · khoảng **$53** | 3,3–6,6 GB · **$6–12** |
| 4 phòng đầy, 3 giờ/ngày | 376,4 GB · khoảng **$366** | 1,71 tỷ đọc, 155,5 triệu ghi · khoảng **$652** | 39,8–79,6 GB · **$6–12** nếu đạt thử tải |
| 10 phòng đầy, 4 giờ/ngày | 1.254,5 GB · khoảng **$1.244**, giả định tăng số instance hoặc giảm tốc độ ghi vì 1.200 ghi/giây tại đỉnh | 5,70 tỷ đọc, 518,4 triệu ghi · khoảng **$2.176** | 132,7–265,4 GB · thử cấu hình **$12–18**, xác nhận lại bằng đo tải |

Ví dụ một phòng có `12 × 11 × 10 × 3.600 × 30` lượt cập nhật tới người khác. Nhân với 220 byte cho RTDB, hoặc tính các lượt đọc tương ứng cho mô hình Firestore. Công thức WebSocket dùng `12 × 10 × 3.600 × 30` gói nhận vì mỗi gói chứa trạng thái nhiều người. Mô hình Firestore minh họa ghi vị trí từng người vào từng tài liệu. Gom toàn phòng vào tài liệu dùng chung sẽ đổi số thao tác, đồng thời cần một dịch vụ gom dữ liệu và vẫn chịu cập nhật tài liệu nóng. Đo byte thực, tỷ lệ đứng yên và số giờ phòng đầy sau pilot để thay giả định.

## Rủi ro và tiêu chí kiểm tra

| Rủi ro | Cách xử lý và kiểm tra |
| --- | --- |
| Đọc nhầm dữ liệu riêng, spam và quấy rối | Quyền theo UID, phạm vi hội thoại và vai trò, hạn mức theo UID và IP, danh sách chặn và kênh báo cáo. Chạy Emulator cho ca truy cập chéo, người ngoài đội đọc tin, chặn giữa phiên, token hết hạn, báo cáo trùng và mất mạng. Đọc lại toàn bộ luồng legacy trước khi khóa quyền ở đường dẫn cha. |
| Gian lận, cộng thưởng trùng hoặc mất kết quả | Máy chủ kiểm tra input, luật va chạm, đồng hồ và điểm. Kiểm thử đi qua cổng sai thứ tự, gửi câu trả lời sau hạn, gửi lại yêu cầu và ngắt mạng lúc chốt. Kết quả chỉ lên bảng sau khi đã lưu. Đối soát biên nhận khi trình xử lý thử lại. |
| Phòng đầy, mạng di động và khởi động lại | Thử mất gói, RTT 150 ms, tab nền và nối lại với nhiều thiết bị. Mục tiêu thử tải tại Việt Nam là RTT p95 dưới 150 ms, độ trễ từ tick máy chủ tới nhận bản cập nhật p95 dưới 250 ms ở mạng ổn định, và bước mô phỏng p95 dưới 50 ms. Theo dõi CPU, RAM, trễ event loop, lỗi kết nối và egress theo phòng. Dừng nhận trận mới khi bảo trì, cho trận đang chạy chốt hoặc hủy an toàn. |
| Vượt ngân sách dựng hình | Đo mốc solo và đủ 12 người ở cả 5 vùng `?debug&tp=`, ngày/đêm, mobile và desktop. Đo thêm Chợ Nổi lúc đua, Lễ Hội Hồi 4 và đồng đội đứng cùng vùng. Mục tiêu V2 **< 90 draw calls**, V1 **≤ 118 tại Cầu tre**. Ghi FPS, tam giác, draw calls và so với solo. Giảm số lô render hoặc chi tiết avatar từ xa nếu vượt ngân sách. |
| Chi phí tăng theo tải | Tách dự án thử, theo dõi mức tải hiện diện, độ dài lịch sử chat, số phiên đồng thời và byte/gói. Cài cảnh báo ngân sách và giới hạn mở phòng mới trong đợt thử. Chỉ ghi dữ liệu cần cho vận hành, tránh đưa token, email hoặc toàn văn tin nhắn vào log. |

## Thứ tự triển khai sau khi duyệt

| Task | Kết quả cần đạt trước bước kế |
| --- | --- |
| **T19 · Hồ sơ và hiện diện** | Dùng lại UID Firebase, tạo hồ sơ công khai, mã bạn và trạng thái theo kết nối. Thay luồng tra cứu/counter legacy trước khi siết quyền. Thử hai tab và đăng xuất một tab. |
| **T20 · Bạn bè** | Tìm theo tên hoặc mã, gửi/nhận/hủy/chấp nhận/từ chối lời mời, danh bạ và chặn trên `/profile` và trong game. Đối chiếu dữ liệu RTDB cũ, thử chuyển đổi bằng dữ liệu mẫu. |
| **T21 · Chat** | Nhắn riêng, chat vùng đảo, chặn, lọc và báo cáo. Thử chat vùng trong phiên thử nghiệm do API cấp trước khi có đồng bộ avatar. T22 thay nguồn xác nhận vùng bằng vị trí máy chủ phòng trước khi bật công khai. |
| **T22 · Thế giới 3D** | Colyseus một tiến trình, tối đa 12 người, 10 Hz, nội suy, nhãn tên và bong bóng chat. Thử 3 tài khoản thật và tải đủ 12 người, hoàn thành đo draw calls và nối lại trước khi thêm thử thách đội. |
| **T23 · Đội** | Tạo/mời/rời đội, chuyển đội trưởng khi rời, chat đội và dấu đồng đội trên minimap. Thử lời mời hết hạn, hai lời mời đồng thời và ghép vào phòng gần đầy. |
| **T24 · Hợp tác** | Ba Trụ Đèn Đá và rương hai người. Máy chủ xác nhận người tham gia, ghi Xu/EXP một lần mỗi UID và thử gửi lại/đứt mạng lúc nhận. |
| **T25 · Khung minigame** | Sảnh, ghế, đếm ngược, nối lại, kết quả và bảng xếp hạng. Giao trọn một quiz thời gian thực về thẻ bài, kiểm tra người đến muộn và server restart. |
| **T26 · Hai minigame** | Đua Thuyền Hoa Đăng và ghép thẻ dùng chung khung T25. Kiểm tra tính công bằng của tốc độ thuyền, quyền xem thẻ và lưu kết quả. |
| **T27 · Hoàn thiện** | Rà rules từng collection/nhánh và lưu file trong repo để duyệt. Chạy Emulator, thử ba tài khoản và tải đủ 12 người, đo lại cả 5 vùng, kiểm tra thoát/vào và quay về solo khi tắt online. |

**Điểm chốt trước T19.** Duyệt kiến trúc Firebase + Colyseus, giới hạn ghế và cấu hình pilot, phạm vi hồ sơ công khai, thời hạn lưu chat/báo cáo, cùng phương án chuyển dữ liệu bạn bè và ví Xu/EXP. T19 bắt đầu sau khi có quyết định duyệt.

---

## Phương án 0 đồng (đã duyệt 02/12/2026)

Người dùng chốt làm T19–T27 **không tốn thêm tiền** (brief: `docs/briefs/online-0-dong.md`). Mục này **thay thế** các phần cần máy chủ ở trên; các phần còn lại (quyền theo UID, giữ chơi solo, ngân sách draw call) vẫn áp dụng.

### Ràng buộc
- Chỉ Firebase **Spark**: Auth, Realtime Database (RTDB), Hosting. Không Cloud Functions, không Admin SDK, không Colyseus, không thư viện npm mới.
- **Toàn bộ dữ liệu online nằm trong RTDB dưới nhánh `online/`** (không dùng Firestore cho phần online). Lý do: một ngôn ngữ rules, `onDisconnect` sẵn có, rules RTDB đọc được `root`/`newData`/`now` để kiểm khóa cặp UID, giới hạn ghế và hạn giờ; tránh hạn mức 50k đọc/ngày của Firestore với listener chat/phòng.
- Rules viết thành file `database.rules.json` trong repo; **người dùng tự duyệt và deploy** (`firebase deploy --only database`). Orchestrator chỉ deploy kênh hosting `demo-react`, không đụng rules.
- Nhánh dữ liệu cũ (`players/`, `friends/`, `friendRequests/`, `friendRequestsSent/`…) giữ nguyên hành vi; phần online chỉ đọc `players/{uid}` của chính mình.

### Bảng thay thế
| Phần trong T18 | Thay bằng (0 đồng) | Task |
|---|---|---|
| API Admin SDK kiểm quyền ghi | Security Rules kiểm `auth.uid`, schema, độ dài, khóa cặp UID, ghế `0..7` | T19→T27 |
| Hiện diện qua dịch vụ tổng hợp | `online/presence/{uid}/connections/{connId}` + `onDisconnect` + `.info/connected`; client tự gộp nhiều tab (`summarizePresence`) | T29 |
| Firestore hồ sơ/mã bạn/quan hệ | RTDB `online/profiles`, `online/friendCodes` (giữ chỗ bằng transaction + rule `!data.exists()`), `online/friends`, `online/friendRequests`, `online/blocks` | T19, T20 |
| Chat lọc/giới hạn phía server | Rules: ≤ 240 ký tự, `from == auth.uid`, `at == now`, cách tin trước ≥ 2 s qua `online/chatMeta/{uid}/lastMessageAt`; lọc từ cấm ở client; chỉ đọc `limitToLast(30)` | T21, T31 |
| Colyseus 10 Hz | `online/rooms/{roomId}/players/{uid}`, gửi **4 Hz và chỉ khi di chuyển**, tọa độ làm tròn 2 chữ số, client nội suy đệm 180 ms; phòng tối đa **8** người (ghế `seats/0..7`) | T22, T32 |
| Máy chủ trọng tài minigame/hợp tác | "Chủ phòng" = người vào sớm nhất (`joinedAt` nhỏ nhất, hòa thì UID nhỏ hơn); câu hỏi sinh tất định từ `seed`; rules chặn trả lời quá hạn và nhận thưởng trùng (`online/rewardClaims/{uid}/{claimId}` ghi một lần — schema chi tiết ở `docs/specs/T24.md`, `T25.md`) | T24, T25, T26 |

### Lớp giao tiếp thay được
```
frontend/src/online/
  config.js              hằng số + dựng đường dẫn
  store/firebaseStore.js bộ chuyển RTDB (get/set/update/push/transaction/subscribe/onDisconnect)
  store/memoryStore.js   bộ chuyển trong bộ nhớ cho node --test (nhiều client chung 1 "server")
  transport/*Service.js  dịch vụ theo miền: profile, presence, friends, chat, rooms, teams, matches
  transport/index.js     createOnline({ store }) → { profile, presence, friends, chat, rooms, teams, matches }
  logic/*.js             logic thuần: mã bạn, gộp hiện diện, lọc từ, giới hạn tốc độ, nội suy, chọn chủ phòng, chấm quiz…
  hooks/*.js             hook React dùng dịch vụ
```
Game và trang chỉ gọi dịch vụ trong `transport/`. Khi có máy chủ Colyseus (Oracle Cloud Always Free), chỉ thay `rooms`/`matches` service, không viết lại game.

### Ước tính băng thông (hạn Spark 10 GB tải xuống/tháng, 100 kết nối đồng thời)
Giả định mỗi cập nhật vị trí nhận được tốn **~150 byte** (JSON ~55 byte + khung giao thức/TLS). Phòng 8 người, 4 Hz:
- Mọi người cùng di chuyển: mỗi client nhận `7 × 4 × 150 = 4,2 kB/s`; cả phòng `33,6 kB/s ≈ 121 MB/giờ`.
- Thực tế ~50% thời gian đứng yên/đọc hội thoại (không gửi): **≈ 60 MB/giờ phòng đầy**.
- 10 GB/tháng ≈ **170 giờ phòng đầy/tháng ≈ 5,5 giờ/ngày** (hoặc ~85 giờ nếu mọi người chạy liên tục).
- Chat vùng: mỗi lần mở kênh tải 30 tin × ~200 byte = 6 kB; vài tin/phút → không đáng kể. Hiện diện bạn bè: vài trăm byte/lần đổi trạng thái.
- Kết nối: mỗi tab đăng nhập = 1 kết nối RTDB (đã có sẵn do `useHarborProgress`). Trần 100 → tối đa ~12 phòng đầy; đặt `MAX_ROOMS = 10` để chừa chỗ cho trang khác.
- Ghi: 8 người × 4 Hz = 32 ghi/s/phòng, xa mốc ~1.000 ghi/s.

**Công tắc khẩn:** `online/config` (`enabled`, `maxRoomSize`, `positionHz`) do người dùng sửa trên console; client đọc một lần khi vào. `enabled: false` → mọi người chơi solo. Người dùng theo dõi Usage trong Firebase console; Spark vượt hạn mức thì RTDB tạm dừng tới tháng sau (không phát sinh tiền).

### Rủi ro chấp nhận ở quy mô demo/cuộc thi
Client có quyền nhiều hơn mô hình máy chủ: có thể sửa vị trí của chính mình (rules chỉ kiểm biên bản đồ), biết trước đáp án quiz (sinh từ `seed` công khai), tự khai điểm xếp hạng trong trần hợp lệ, xem bố cục lá bài trong ghép thẻ. Rules vẫn chặn: ghi hộ người khác, nhận thưởng trùng, trả lời quá hạn, vượt 8 ghế, nhắn cho người đã chặn mình, spam nhanh hơn 1 tin/2 s. Bảng xếp hạng ghi rõ "thử nghiệm".
