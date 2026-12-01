Đọc AGENTS.md, LOG.md, TASKS.md và GRAPH_REPORT.md (nếu có).

Nếu HANDOFF.md tồn tại và ghi FAIL: sửa lỗi đó trước, không làm task mới.
Nếu không: làm đúng MỘT task "- [ ]" đầu tiên trong TASKS.md (bỏ qua task "[~]").

QUY TẮC:
- Chỉ tạo/sửa file code của task. KHÔNG sửa TASKS.md và LOG.md.
- TUYỆT ĐỐI KHÔNG chạy lệnh git nào (commit, push, checkout, branch, stash, reset...). Việc git do Antigravity làm.
- Tuân thủ AGENTS.md: không xóa file cũ, giữ tương thích ngược V1, dùng InstancedMesh/mergeGeometries và gọi dispose() khi unmount.
- Làm xong chạy `npm --prefix frontend run build` để tự kiểm tra (0 lỗi). Nếu task có logic thuần, chạy thêm script kiểm thử trong `scripts/`.
- Nếu không làm được hoặc chưa chắc, ghi rõ vào HANDOFF.md, không làm bừa.

CUỐI CÙNG: ghi đè file HANDOFF.md ở thư mục gốc gồm:
- Mã task đã làm
- Danh sách file đã tạo/sửa
- Build: PASS hoặc FAIL (kèm lỗi nếu có)
- Cách kiểm tra bằng mắt & số đo dự kiến
- Điều chưa chắc chắn