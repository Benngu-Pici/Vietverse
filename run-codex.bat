@echo off
cd /d "E:\Vietverse\Vietverse - demo"
if not exist logs mkdir logs
git checkout demo-react
git pull --ff-only

codex --help 2>&1 | findstr /C:"--full-auto" >nul
if %errorlevel%==0 (
  codex --full-auto exec "Doc prompts/codex.md va lam dung theo huong dan trong do." >> logs\codex.txt 2>&1
) else (
  codex exec --sandbox workspace-write "Doc prompts/codex.md va lam dung theo huong dan trong do." >> logs\codex.txt 2>&1
)