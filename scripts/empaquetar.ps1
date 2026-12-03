# Genera un .zip limpio (sin node_modules, dist, .env ni .git). Uso: npm run empaquetar:win
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$nombre = "arbol-de-problemas-$(Get-Date -Format 'yyyyMMdd-HHmm')"
$tmp = Join-Path $env:TEMP $nombre
$salida = Join-Path (Get-Location) "entrega\$nombre.zip"
New-Item -ItemType Directory -Force entrega | Out-Null
if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
New-Item -ItemType Directory $tmp | Out-Null

$excluirDirs = @('node_modules','dist','entrega','.git','.vercel')
Get-ChildItem -Force | Where-Object { $excluirDirs -notcontains $_.Name } | ForEach-Object {
  if ($_.Name -like '.env*' -and $_.Name -ne '.env.example') { return }
  if ($_.Extension -eq '.zip') { return }
  Copy-Item $_.FullName -Destination $tmp -Recurse -Force
}
Compress-Archive -Path "$tmp\*" -DestinationPath $salida -Force
Remove-Item $tmp -Recurse -Force
Write-Host "Paquete creado: $salida"
