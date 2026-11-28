@echo off
chcp 65001 >nul
title Настройка файла подкачки Windows (Pagefile 32GB - 48GB)

echo ====================================================================
echo Запрос прав Администратора для настройки файла подкачки...
echo ====================================================================

net session >nul 2>&1
if %errorLevel% == 0 (
    echo Права администратора уже получены. Запуск настройки...
    powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0fix_pagefile.ps1"
) else (
    echo Пожалуйста, подтвердите запрос Администратора (UAC) в появившемся окне...
    powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "Start-Process powershell.exe -ArgumentList '-NoProfile -ExecutionPolicy Bypass -File \"\"%~dp0fix_pagefile.ps1\"\"' -Verb RunAs"
)

echo.
echo ====================================================================
echo Завершено.
echo ====================================================================
pause
