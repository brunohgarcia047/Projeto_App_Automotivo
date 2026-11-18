# Compartilhar o AutoApp por link temporario (Cloudflare Tunnel).
# Chamado por compartilhar.bat. Texto sem acentos de proposito, para funcionar em qualquer Windows.
param([switch]$SemEspera)

$ErrorActionPreference = "Stop"
$raiz = Split-Path -Parent $MyInvocation.MyCommand.Path
$pastaApp = Join-Path $raiz "app"
$porta = 3000
$log = Join-Path $env:TEMP "autoapp-tunel.log"

function Escrever($msg, $cor = "Gray") { Write-Host $msg -ForegroundColor $cor }
function PortaAberta {
    try { $c = New-Object Net.Sockets.TcpClient; $c.Connect("127.0.0.1", $porta); $c.Close(); return $true } catch { return $false }
}
function Responde($url, $limite = 15) {
    try { return (Invoke-WebRequest $url -UseBasicParsing -TimeoutSec $limite).StatusCode -eq 200 } catch { return $false }
}

Escrever "============================================" "Cyan"
Escrever "  AutoApp - compartilhar por link temporario" "Cyan"
Escrever "============================================" "Cyan"
Escrever ""

# 1) Programa do tunel
$cf = @(
    "C:\Program Files (x86)\cloudflared\cloudflared.exe",
    "C:\Program Files\cloudflared\cloudflared.exe",
    (Join-Path $env:LOCALAPPDATA "Microsoft\WinGet\Links\cloudflared.exe")
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $cf) { $g = Get-Command cloudflared -ErrorAction SilentlyContinue; if ($g) { $cf = $g.Source } }
if (-not $cf) {
    Escrever "Instalando o programa do tunel (so na primeira vez)..." "Yellow"
    winget install --id Cloudflare.cloudflared --exact --silent --accept-source-agreements --accept-package-agreements | Out-Null
    $cf = @("C:\Program Files (x86)\cloudflared\cloudflared.exe", "C:\Program Files\cloudflared\cloudflared.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
}
if (-not $cf) { Escrever "Nao consegui instalar o cloudflared. Instale com: winget install --id Cloudflare.cloudflared" "Red"; exit 1 }

# 2) App
if (PortaAberta) {
    Escrever "O app ja esta no ar em http://localhost:$porta" "Green"
} else {
    if (-not (Test-Path (Join-Path $pastaApp "node_modules"))) {
        Escrever "Instalando as bibliotecas do app (so na primeira vez, pode levar alguns minutos)..." "Yellow"
        Start-Process -FilePath "cmd.exe" -ArgumentList "/c", "npm install" -WorkingDirectory $pastaApp -Wait -WindowStyle Minimized
    }
    Escrever "Iniciando o app..." "Yellow"
    Start-Process -FilePath "cmd.exe" -ArgumentList "/c", "npm run dev" -WorkingDirectory $pastaApp -WindowStyle Minimized
    $ok = $false
    for ($i = 0; $i -lt 90; $i++) { Start-Sleep 2; if ((PortaAberta) -and (Responde "http://localhost:$porta/" 10)) { $ok = $true; break } }
    if (-not $ok) { Escrever "O app nao respondeu em 3 minutos. Rode o iniciar.bat e veja a mensagem de erro." "Red"; exit 1 }
    Escrever "App no ar." "Green"
}

# 3) Tunel
Get-Process cloudflared -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
$tunel = $null
try {
    # A Cloudflare limita quantos links temporarios se pode criar em pouco tempo (erro 429): espera e tenta de novo.
    $link = $null
    for ($tentativa = 1; $tentativa -le 6 -and -not $link; $tentativa++) {
        if ($tentativa -gt 1) { Escrever "A Cloudflare pediu para esperar um pouco (limite de links). Tentando de novo em 30 segundos... ($tentativa de 6)" "Yellow"; Start-Sleep 30 }
        if ($tunel -and -not $tunel.HasExited) { Stop-Process -Id $tunel.Id -Force -ErrorAction SilentlyContinue }
        if (Test-Path $log) { Remove-Item $log -Force -ErrorAction SilentlyContinue }
        Escrever "Abrindo o tunel..." "Yellow"
        $tunel = Start-Process -FilePath $cf -ArgumentList "tunnel", "--url", "http://localhost:$porta", "--no-autoupdate" -RedirectStandardError $log -WindowStyle Hidden -PassThru
        for ($i = 0; $i -lt 20; $i++) {
            Start-Sleep 2
            if (Test-Path $log) {
                $m = Select-String -Path $log -Pattern "https://[a-z0-9-]+\.trycloudflare\.com" -ErrorAction SilentlyContinue | Select-Object -First 1
                if ($m) { $link = $m.Matches[0].Value; break }
                if (Select-String -Path $log -Pattern "provisioning failed" -ErrorAction SilentlyContinue) { break }
            }
            if ($tunel.HasExited) { break }
        }
    }
    if (-not $link) { Escrever "Nao consegui obter o link agora. Tente de novo em alguns minutos. Detalhes em: $log" "Red"; exit 1 }

    # 4) So mostra o link quando ele realmente abre (o endereco leva ate 1 minuto para propagar)
    Escrever "Aguardando o link ficar disponivel..." "Yellow"
    $abre = $false
    for ($i = 0; $i -lt 30; $i++) {
        if (Responde $link 20) { $abre = $true; break }
        Start-Sleep 4
    }

    Set-Clipboard -Value $link
    Escrever ""
    Escrever "============================================" "Green"
    Escrever "  LINK PARA COMPARTILHAR (ja copiado):" "Green"
    Escrever ""
    Escrever "  $link" "White"
    Escrever ""
    if ($abre) { Escrever "  Testado: o link esta abrindo." "Green" }
    else { Escrever "  Aviso: ainda nao consegui abrir por aqui. Espere 1 minuto e tente no navegador." "Yellow" }
    Escrever "  Vale enquanto esta janela estiver aberta." "Gray"
    Escrever "============================================" "Green"
    Escrever ""

    if ($SemEspera) { return }
    Read-Host "Aperte Enter para desligar o link"
}
finally {
    if ($tunel -and -not $tunel.HasExited) { Stop-Process -Id $tunel.Id -Force -ErrorAction SilentlyContinue }
}
