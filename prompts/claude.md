Đọc AGENTS.md, LOG.md, TASKS.md và BATCH_PLAN.md.

Nếu HANDOFF.md tồn tại và có chữ FAIL: chỉ tập trung sửa dứt điểm toàn bộ lỗi được nêu trong HANDOFF.md cho các task thuộc BATCH_PLAN.md.
Nếu không: thực hiện tuần tự TẤT CẢ các task được liệt kê trong BATCH_PLAN.md (bỏ qua task "[~]" hoặc đã "[x]"). Nếu trên disk đã có sẵn code làm dở của task đầu trong lô, tiếp tục hoàn thiện các task còn lại của lô.

QUY TẮC BẮT BUỘC:
1. Chỉ tạo hoặc sửa mã nguồn của các task trong BATCH_PLAN.md.
2. KHÔNG sửa TASKS.md, KHÔNG ghi LOG.md, KHÔNG xóa BATCH_PLAN.md.
3. KHÔNG chạy bất kỳ lệnh git nào (status, add, commit, push, checkout, stash...). Việc git do Antigravity làm.
4. KHÔNG chạy lệnh deploy, KHÔNG mở preview server hay trình duyệt playtest (Antigravity làm ở bước duyệt).
5. Tuân thủ AGENTS.md: không xóa file cũ, giữ tương thích ngược V1, dùng InstancedMesh/mergeGeometries, gọi dispose() khi unmount, giữ bảng màu Sơn Mài & Giấy Dó, draw calls V2 < 90.
6. Không cài thư viện npm mới.
7. Chạy `npm --prefix frontend run build` sau khi hoàn tất cả lô để đảm bảo 0 lỗi. Nếu task có logic thuần, chạy thêm script kiểm thử liên quan trong `scripts/` bằng `node`.
8. Chạy không người trông: không hỏi lại người dùng. Nếu không làm được hoặc chưa chắc, ghi rõ vào HANDOFF.md, không làm bừa.

KẾT THÚC LÔ: Ghi đè file HANDOFF.md tại thư mục gốc gồm:
- Phạm vi lô đã làm (ví dụ: T06..T07)
- Tóm tắt thay đổi & danh sách file đã tạo/sửa theo từng task
- Build: PASS hoặc FAIL (kèm lỗi nếu có)
- Điểm cần Antigravity kiểm tra kỹ khi playtest tổng quan cả Phần
