@AGENTS.md

## Ghi chú riêng cho Claude Code

- Claude Code thay Codex làm agent viết code. Antigravity (`agy`) vẫn duyệt, commit, push và deploy theo `prompts/agy.md`.
- Khi chạy tự động (`orchestrator.ps1` / `run-claude.bat`): làm theo `prompts/claude.md`. Không chạy lệnh git, không sửa `TASKS.md` / `LOG.md`, ghi kết quả vào `HANDOFF.md`.
- Khi người dùng giao việc trực tiếp trong chat (không có `BATCH_PLAN.md`): làm đúng task được giao. Chỉ commit/push khi người dùng yêu cầu. Không bao giờ `push --force`, không đổi nhánh khỏi `demo-react`.
- Thư mục `E:\Vietverse\Vietverse` (nhánh `master`) là bản live, không đụng vào.
- Trên Windows dùng `python` thay `python3`. Script trong `scripts/` chạy bằng `node`.
- Câu hỏi về kiến trúc: xem `graphify-out/GRAPH_REPORT.md` trước. Graph được dựng từ commit `611cc69f`, có thể đã cũ.
