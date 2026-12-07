# Firebase của bản dự thi

Bản dự thi dùng project `vietverse-benvansac-demo` và Realtime Database ở `asia-southeast1`. Auth, phòng khám phá, bạn bè và tiến trình dự thi dùng project này. Trang Khám Phá và Thư viện đọc nội dung công khai từ Firestore hiện có. [Trang quản trị Firebase](https://console.firebase.google.com/project/vietverse-benvansac-demo/overview)

## Kích hoạt để chơi từ hai thiết bị

1. Trong Authentication, bật phương thức đăng nhập Google, chọn email hỗ trợ và kiểm tra tên miền Hosting trong Authorized domains. [Phương thức đăng nhập](https://console.firebase.google.com/project/vietverse-benvansac-demo/authentication/providers)
2. Chạy kiểm tra rules từ thư mục gốc bằng `node scripts/check-rules.mjs --strict`. Chủ dự án phát hành rules tới đúng project dự thi. [Rules của database dự thi](https://console.firebase.google.com/project/vietverse-benvansac-demo/database/vietverse-benvansac-demo-default-rtdb/rules)

   ```powershell
   firebase deploy --only database --project vietverse-benvansac-demo
   ```

3. Build chế độ dự thi và phát hành Hosting. `frontend/dist` chứa bản build.

   ```powershell
   npm --prefix frontend run build:competition
   firebase deploy --only hosting --project vietverse-benvansac-demo
   ```

4. Mở Bến Vạn Sắc trên hai thiết bị, đăng nhập hai tài khoản Google khác nhau, vào cùng vùng. Mở Túi Hành Lý để xem tình trạng kết nối, danh sách bạn bè và phòng trò chơi. [Hosting dự thi](https://vietverse-benvansac-demo.web.app/game3d)

## Kiểm thử cô lập

```powershell
firebase emulators:exec --only auth,database --project demo-vietverse "node frontend/tests/online-emulator.mjs"
```

Rules lưu tiến trình cho chủ tài khoản tại `players/{uid}`. Hồ sơ hiển thị ở `online/profiles` gồm tên và ngoại hình. Bản rules cũ nằm ở [database.rules.legacy.json](../database.rules.legacy.json) để đối chiếu. Bản dự thi bắt đầu với tài khoản và tiến trình riêng.
