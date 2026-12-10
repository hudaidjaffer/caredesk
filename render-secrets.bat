@echo off
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0render-secrets.ps1"
pause
