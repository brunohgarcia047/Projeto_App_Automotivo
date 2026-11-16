@echo off
chcp 65001 >nul
title AutoApp - compartilhar por link temporário
setlocal

set "CF=C:\Program Files (x86)\cloudflared\cloudflared.exe"
set "LOG=%TEMP%\autoapp-tunel.log"

if not exist "%CF%" (
  echo O programa do tunel ^(cloudflared^) nao foi encontrado.
  echo Instale com:  winget install --id Cloudflare.cloudflared
  pause
  exit /b 1
)

echo ============================================
echo   AutoApp - compartilhar por link temporario
echo ============================================
echo.

rem 1) Sobe o app se a porta 3000 ainda nao estiver respondendo.
netstat -ano | findstr /r /c:":3000 .*LISTENING" >nul
if errorlevel 1 (
  echo Iniciando o app...
  start "AutoApp - servidor local" /min cmd /c "cd /d "%~dp0app" && npm run dev"
  echo Aguardando o app ficar pronto...
  :espera
  timeout /t 2 /nobreak >nul
  netstat -ano | findstr /r /c:":3000 .*LISTENING" >nul
  if errorlevel 1 goto espera
) else (
  echo O app ja esta no ar em http://localhost:3000
)

rem 2) Abre o tunel e espera o link aparecer.
if exist "%LOG%" del "%LOG%"
echo Abrindo o tunel...
start "AutoApp - tunel" /min cmd /c ""%CF%" tunnel --url http://localhost:3000 --no-autoupdate 2> "%LOG%""

set "LINK="
set /a tentativas=0
:procura
timeout /t 2 /nobreak >nul
set /a tentativas+=1
for /f "usebackq delims=" %%U in (`powershell -NoProfile -Command "$m = Select-String -Path '%LOG%' -Pattern 'https://[a-z0-9-]+\.trycloudflare\.com' -ErrorAction SilentlyContinue | Select-Object -First 1; if ($m) { $m.Matches[0].Value }"`) do set "LINK=%%U"
if not defined LINK if %tentativas% lss 40 goto procura

if not defined LINK (
  echo Nao consegui obter o link. Veja o arquivo %LOG%
  pause
  exit /b 1
)

echo %LINK%| clip
echo.
echo ============================================
echo   LINK PARA COMPARTILHAR (ja copiado):
echo.
echo   %LINK%
echo.
echo   Pode levar ate 1 minuto para o link comecar a abrir.
echo   Vale enquanto esta janela estiver aberta.
echo   Feche esta janela para desligar o link.
echo ============================================
echo.
pause >nul
taskkill /f /im cloudflared.exe >nul 2>&1
