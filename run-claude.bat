@echo off
cd /d "E:\Vietverse\Vietverse - demo"
if not exist logs mkdir logs
git checkout demo-react
git pull --ff-only

claude -p "Doc prompts/claude.md va lam dung theo huong dan trong do." --permission-mode acceptEdits --allowedTools "Bash(npm --prefix frontend run build*)" "Bash(npm --prefix frontend run build)" "Bash(node scripts/*)" --disallowedTools "Bash(git *)" "Bash(firebase *)" "Bash(npm install*)" "Bash(npm --prefix frontend install*)" >> logs\claude.txt 2>&1
