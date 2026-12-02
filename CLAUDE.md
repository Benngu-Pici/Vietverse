@AGENTS.md

## Ghi chú riêng cho Claude Code

- Claude Code đảm nhận 2 vai: **Architect** (`.claude/agents/architect.md`) và **Builder** (`.claude/agents/builder.md`). Antigravity đảm nhận **QA** và **Reviewer** (`.agents/agents/`). Xem mục 0 của AGENTS.md.
- Khi người dùng giao việc trực tiếp trong chat (không có `BATCH_PLAN.md`): làm đúng việc được giao, dùng skill đúng loại (`vietverse-game3d` hoặc `vietverse-web`). Chỉ commit/push khi người dùng yêu cầu. Không bao giờ `push --force`, không đổi nhánh khỏi `demo-react`.
- Thư mục `E:\Vietverse\Vietverse` (nhánh `master`) là bản live, không đụng vào.
- Trên Windows dùng `python` thay `python3`. Script trong `scripts/` chạy bằng `node`.
- Tiết kiệm token: tra `graphify query` / `explain` / `path` / `section` trước khi grep hay đọc file (xem mục graphify bên dưới). Graph cập nhật tự động sau mỗi commit (git hook); tự chạy `graphify update .` sau khi sửa code.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.
