@echo off
cd /d "E:\Vietverse\Vietverse - demo"
if not exist logs mkdir logs
agy -p "Doc prompts/agy.md va lam dung theo huong dan trong do." >> logs\agy.txt 2>&1
