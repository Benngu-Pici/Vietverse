@echo off
cd /d "E:\Vietverse\Vietverse - demo"
if not exist logs mkdir logs
git checkout demo-react
git pull --ff-only
codex exec --full-auto "Doc prompts/codex.md va lam dung theo huong dan trong do." >> logs\codex.txt 2>&1
