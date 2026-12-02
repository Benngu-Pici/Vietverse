Đọc AGENTS.md, TASKS.md, LOG.md, BATCH_PLAN.md, HANDOFF.md và chạy `git status --porcelain`.

Nếu `git status --porcelain` rỗng thì dừng ngay, không làm gì.

### BƯỚC A — Kiểm tra tổng quan toàn bộ Phần trong `BATCH_PLAN.md`
1. Xem toàn bộ thay đổi qua `git status` và `git diff`.
2. Đối chiếu mọi task được liệt kê trong `BATCH_PLAN.md` với tiêu chí của `TASKS.md` và `AGENTS.md`:
   - Không xóa nhầm file cũ, chỉ thao tác trong `E:\Vietverse\Vietverse - demo` trên nhánh `demo-react`.
   - Kiểm tra rò rỉ bộ nhớ Three.js (thiếu `dispose()`), ngân sách `< 90 draw calls` ở V2, và bảng màu Sơn Mài & Giấy Dó.
   - Nếu phát hiện lỗi logic, UI hoặc thiếu sót nhỏ ở bất kỳ task nào trong lô, tự sửa trực tiếp (tối đa 2 vòng sửa).

### BƯỚC B — Build & Playtest thực tế cả Phần
1. Chạy `npm --prefix frontend run build` — bắt buộc `0` lỗi.
2. Chạy các script kiểm thử liên quan trong `scripts/` (nếu có).
3. Với các lô có giao diện/cảnh 3D (trừ lô chỉ viết tài liệu như T18):
   - Chạy `npm --prefix frontend run preview` kết hợp `node scripts/playtest-harbor.mjs` hoặc kiểm tra trực tiếp qua `?debug` và `?debug&tp=` tại đủ 5 vùng (`lang`, `doi-truc`, `hai-dang`, `cho-noi`, `dao-suong-mu`).
   - Đảm bảo không lỗi console WebGL/Audio và `gl.info.render.calls < 90` ở mọi vùng.

### BƯỚC C — Chốt sổ cả Phần, Push Git & Deploy (chỉ chạy khi Bước A & B PASS)
1. Đánh dấu `- [x]` cho **TẤT CẢ** các task trong `BATCH_PLAN.md` trên file `TASKS.md`.
2. Nối thêm 1 mục nhật ký tổng hợp cả Phần theo mục 8 của `AGENTS.md` vào cuối `LOG.md` (ghi rõ thời gian, dải task `Txx..Tyy`, file chính, kết quả build, số đo FPS / draw calls / tam giác, trạng thái deploy, ghi chú cho Phần sau).
3. Xóa cả 2 file `HANDOFF.md` và `BATCH_PLAN.md` để dọn sạch trạng thái.
4. Chạy tuần tự:
   - `git add -A`
   - `git commit -m "feat(game3d): hoan thanh Txx..Tyy"`
   - `git push origin demo-react`
   *(Cấm `git push --force`, cấm đổi nhánh).*
5. Chạy lệnh deploy bản thử nghiệm cho nhánh `demo-react` (TUYỆT ĐỐI KHÔNG deploy lên kênh live `vvss-b7a49.web.app`).

### NẾU FAIL (sau tối đa 2 lần tự sửa vẫn lỗi)
- KHÔNG đánh dấu `[x]` trong `TASKS.md`, KHÔNG commit, KHÔNG push, KHÔNG deploy.
- Ghi đè `HANDOFF.md` với chữ `FAIL` ở dòng đầu tiên kèm nguyên nhân chi tiết theo từng task lỗi để Claude (agent viết code) sửa ở vòng lặp sau.