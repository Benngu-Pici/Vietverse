Đọc AGENTS.md, HANDOFF.md và chạy git diff.

Nếu git diff rỗng thì dừng, không làm gì.

1. Review thay đổi: tìm bug, rò rỉ bộ nhớ three.js, chỗ lệch AGENTS.md, vượt 90 draw calls. Sửa lỗi nhỏ nếu có.
2. Chạy npm run build trong thư mục frontend.
3. Nếu build PASS:
   - Đánh dấu [x] cho task trong TASKS.md.
   - Thêm tóm tắt ngắn vào LOG.md.
   - git add -A, git commit -m "Txx: mô tả ngắn", git push origin demo-react
4. Nếu build FAIL sau tối đa 2 lần tự sửa: KHÔNG commit, KHÔNG push. Ghi "FAIL" và nguyên nhân vào HANDOFF.md.

Không dùng git push --force, không đổi nhánh.
