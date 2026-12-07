@echo off
chcp 65001 >nul
title Mini-Survivors - Web Edition

echo ============================================
echo   Mini-Survivors - Dang khoi dong tro choi
echo ============================================

python --version >nul 2>&1
if errorlevel 1 (
    echo [LOI] Khong tim thay Python 3 trong PATH.
    echo Hay cai Python 3 hoac mo thu muc nay bang mot HTTP server tinh bat ky.
    pause
    exit /b 1
)

echo Mo trinh duyet tai http://localhost:8080/index.html ...
echo Nhan Ctrl+C trong cua so nay de dung server khi choi xong.
start "" "http://localhost:8080/index.html"
python -m http.server 8080
