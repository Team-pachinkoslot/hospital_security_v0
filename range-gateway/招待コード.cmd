@echo off
rem Double-click to create, list or revoke invite codes for the range gateway.
chcp 65001 >nul
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\invite-tool.ps1"
echo.
pause
