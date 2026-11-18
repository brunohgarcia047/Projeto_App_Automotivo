@echo off
title AutoApp - compartilhar por link temporario
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0compartilhar.ps1"
if errorlevel 1 (
  echo.
  echo Algo deu errado. Leia a mensagem acima.
  pause
)
