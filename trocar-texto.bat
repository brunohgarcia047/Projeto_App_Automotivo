@echo off
chcp 65001 >nul
title AutoApp - trocar texto do site
cd /d "%~dp0"
"C:\Program Files\nodejs\node.exe" trocar-texto.js
echo.
pause
