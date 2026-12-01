Đọc AGENTS.md, TASKS.md, GRAPH_REPORT.md.

Nếu HANDOFF.md tồn tại và ghi FAIL: sửa lỗi đó trước, không làm task mới.
Nếu không: làm đúng MỘT task "- [ ]" đầu tiên trong TASKS.md.

QUY TẮC:
- Chỉ tạo/sửa file code của task. KHÔNG sửa TASKS.md và LOG.md.
- TUYỆT ĐỐI KHÔNG chạy lệnh git nào (commit, push, checkout, branch, stash, reset...). Việc git do Antigravity làm.
- Làm xong chạy npm run build trong thư mục frontend để tự kiểm tra.
- Nếu không làm được hoặc chưa chắc, ghi rõ vào HANDOFF.md, không làm bừa.

CUỐI CÙNG: ghi đè file HANDOFF.md ở thư mục gốc gồm:
- Mã task đã làm
- Danh sách file đã tạo/sửa
- Build: PASS hoặc FAIL (kèm lỗi nếu có)
- Cách kiểm tra bằng mắt
- Điều chưa chắc chắn
