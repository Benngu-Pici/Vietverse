# Vietverse · Quần Đảo Bến Vạn Sắc

**Lĩnh vực đề xuất** Văn hóa, du lịch và bảo tồn giá trị bản địa

Vietverse là trò chơi khám phá 3D trên web. Người chơi theo Rồng Hồng qua năm vùng đảo, thu thập Mảnh Ấn, thắp Hải Đăng Đông và mở Lễ hội Bến Vạn Sắc. Sổ Tay Bản Sắc nối lá bài trong game với bài đọc về địa phương trên Explore.

Ba Người Kể Chuyện Quê Mình đưa người chơi gặp ba vấn đề cụ thể. Đó là truyền nghề in tranh Đông Hồ, bảo vệ nhà cổ Hội An trước ngập lụt và học đờn ca tài tử bằng thực hành cùng người đi trước. Trò chơi dùng nhân vật hư cấu và gắn nguồn trong hội thoại. [Nguồn của ba câu chuyện](briefs/nguoi-ke-chuyen-que-minh.md)

## Tuyến cho ban giám khảo

Mở `/game3d?demo`, đào Hạt Cườm Bến Làng, nghe và gõ ba tiếng Trống Đồng, đặt Mảnh Ấn Đông Sơn, thỉnh Mảnh Ấn Hội An rồi về quảng trường mở Lễ hội. Các nút đưa tới mốc rút ngắn thời gian di chuyển. Nút Đặt lại đưa chuyến tham quan về đầu. Bản chơi thường và bản demo dùng khóa lưu riêng.

Để xem online, mở `/game3d` bằng hai tài khoản Google khác nhau, vào Làng Bến và tiến tới gần nhau. Túi Hành Lý chứa nút Bạn bè, Đội và Trò chơi. Chủ dự án kích hoạt đăng nhập và phát hành rules cùng bản build dự thi. [Hướng dẫn Firebase và Hosting dự thi](FIREBASE_COMPETITION.md)

## Mốc triển khai

| Pha | Tính năng |
| --- | --- |
| 12 | Nhập môn, Sổ Hành Trình, ghim mục tiêu, Túi Hành Lý |
| 13 | Mức thưởng và giá Sạp tập trung, tám huy hiệu, Hộ chiếu PNG |
| 14 | Lời nhờ của Bến sau Lễ hội, Sổ Tay Bản Sắc |
| 15 | Chất lượng Tiết kiệm, nhạc ngũ cung và tải các hộp thoại theo nhu cầu |
| 16 | Firebase dự thi riêng, Người Kể Chuyện Quê Mình, tuyến demo và bộ ảnh |

## Bộ ảnh

Định dạng JPG 1920 × 1080. Ảnh ghi từ preview trình duyệt, giữ tỷ lệ khung hình khi chuyển kích thước. Mỗi ảnh dưới 5 MB.

| Vùng | Ban ngày | Ban đêm |
| --- | --- | --- |
| Làng Bến | [Toàn cảnh quảng trường](submission/01-lang-day.jpg) | [Đèn Lồng Ký Ức](submission/06-lang-night.jpg) |
| Đồi Trúc | [Cổng Cổ Thành Bắc](submission/02-doi-truc-day.jpg) | [Lối vào rừng trúc](submission/07-doi-truc-night.jpg) |
| Hải Đăng Đông | [Vịnh San Hô](submission/03-hai-dang-day.jpg) | [Vịnh San Hô ban đêm](submission/08-hai-dang-night.jpg) |
| Chợ Nổi Nam | [Bến Chợ Nổi](submission/04-cho-noi-day.jpg) | [Bờ nước ban đêm](submission/09-cho-noi-night.jpg) |
| Đảo Sương Mù | [Cảnh quan Đảo Sương Mù](submission/05-dao-suong-mu-day.jpg) | |

[Lễ hội tại Làng Bến](submission/10-lang-festival.jpg)

## Kiểm chứng trước khi gửi

- Bản local đi hết tuyến demo trong 31 giây bằng thao tác trên trình duyệt, đạt 76/90 draw calls tại quảng trường khi mở Lễ hội. Nút Đặt lại hoạt động.
- Firebase emulator chạy ba danh tính độc lập. Hai phiên trình duyệt vào cùng phòng và nhìn thấy nhau. Luồng hồ sơ, kết bạn, chat vùng, tin riêng, đội và sảnh quiz có kiểm tra tự động. [Bảng kiểm online](ONLINE_TEST_CHECKLIST.md)
- Kiểm tra lần cuối đăng nhập Google và đi cùng phòng từ hai thiết bị trên Hosting dự thi sau khi phát hành. Ghi thông số trên điện thoại Android dùng trình diễn.
- Dùng form của ban tổ chức để xác minh hạn, tiêu chí và số ảnh được nhận tại thời điểm nộp. [Form đăng ký trong dự án](Đăng%20ký%20dự%20thi%20-%20Cuộc%20thi%20Online%20Sinh%20viên%20Thế%20hệ%20mới%202026.pdf)
