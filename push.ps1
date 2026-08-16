# Script para subir o VELORA para o GitHub
# Abra o PowerShell nesta pasta e execute: .\push.ps1

Write-Host "=============================================" -ForegroundColor Gold
Write-Host "       Subindo o VELORA para o GitHub       " -ForegroundColor Gold
Write-Host "=============================================" -ForegroundColor Gold

# Verifica se o Git está instalado
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "[!] Git não encontrado. Certifique-se de que instalou o Git e REINICIOU o seu computador ou terminal." -ForegroundColor Red
    Exit
}

# Inicializa o repositório local
if (-not (Test-Path .git)) {
    Write-Host "[+] Inicializando repositório Git local..." -ForegroundColor Cyan
    git init
} else {
    Write-Host "[~] Repositório Git já inicializado localmente." -ForegroundColor Yellow
}

# Adiciona arquivos ao stage
Write-Host "[+] Adicionando arquivos..." -ForegroundColor Cyan
git add .

# Faz o commit
Write-Host "[+] Criando commit..." -ForegroundColor Cyan
git commit -m "feat: site VELORA premium"

# Garante branch main
git branch -M main

# Solicita a URL do GitHub
Write-Host ""
Write-Host "Cole a URL do seu repositório do GitHub" -ForegroundColor Gold
Write-Host "Exemplo: https://github.com/SEU_USUARIO/velora-imoveis.git" -ForegroundColor Gray
$repoUrl = Read-Host "URL do Repositório"

if ([string]::IsNullOrWhiteSpace($repoUrl)) {
    Write-Host "[!] URL inválida. Abortando." -ForegroundColor Red
    Exit
}

# Remove remote existente se houver e adiciona o novo
git remote remove origin 2>$null
git remote add origin $repoUrl

# Push
Write-Host "[+] Enviando arquivos para o GitHub..." -ForegroundColor Cyan
git push -u origin main

Write-Host ""
Write-Host "=============================================" -ForegroundColor Green
Write-Host "   Sucesso! Seus arquivos estão no GitHub.   " -ForegroundColor Green
Write-Host "=============================================" -ForegroundColor Green
