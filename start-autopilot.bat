@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0orchestrator.ps1" -NtfyTopic "vv-k8f3q92xz" %*
