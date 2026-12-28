@echo off
chcp 65001 > nul
title کورد کەپر - سێرڤەری سەرەکی
echo ======================================================
echo       دەستپێکردنی سێرڤەری کورد کەپر (Kurd Cabin)
echo ======================================================
echo.

:: چوونە ناو فۆڵدەری سێرڤەر
cd /d "%~dp0server"

:: پشکنینی بوونی Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [!] بەرنامەی Node.js لەسەر کۆمپیوتەرەکەت نەدۆزرایەوە!
    echo تکایە سەردانی ئەم لینکە بکە و دایبەزێنە: https://nodejs.org
    echo دوای دابەزاندنی، دووبارە ئەم فایلە بکەرەوە.
    pause
    exit /b
)

:: پشکنینی بوونی node_modules
if not exist "node_modules\" (
    echo [*] دابەزاندنی پاکێجە پێویستەکان بۆ یەکەمجار (npm install)...
    call npm install
)

echo [*] دەستپێکردنی سێرڤەر...
echo.
call npm start
pause
