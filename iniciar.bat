@echo off
chcp 65001 >nul
title AutoApp - servidor local
cd /d "%~dp0app"
echo ============================================
echo   AutoApp - iniciando o app em http://localhost:3000
echo   Feche esta janela para parar o app.
echo ============================================
echo.
if not exist node_modules (
  echo Instalando as bibliotecas pela primeira vez. Pode levar alguns minutos...
  call npm install
)
start "" "http://localhost:3000"
call npm run dev
pause
