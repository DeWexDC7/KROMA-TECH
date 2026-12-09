$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$htmlPath = Join-Path $root "catalogo-print.html"
$pdfPath = Join-Path $root "Catalogo-KromaTech.pdf"

if (-not (Test-Path $htmlPath)) {
    throw "No se encontró catalogo-print.html en $htmlPath"
}

$browserCandidates = @(
    "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    "C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    "C:\Program Files\Google\Chrome\Application\chrome.exe",
    "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
)

$browserExe = $null
foreach ($candidate in $browserCandidates) {
    if (Test-Path $candidate) {
        $browserExe = $candidate
        break
    }
}

if (-not $browserExe) {
    throw "No se encontró Microsoft Edge ni Google Chrome para exportar el PDF."
}

if (Test-Path $pdfPath) {
    Remove-Item $pdfPath -Force
}

$fileUri = ([System.Uri]$htmlPath).AbsoluteUri
$tempProfile = Join-Path $env:TEMP ("kroma-pdf-profile-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Force -Path $tempProfile | Out-Null

try {
    $argsList = @(
        "--headless",
        "--disable-gpu",
        "--allow-file-access-from-files",
        "--user-data-dir=$tempProfile",
        "--no-pdf-header-footer",
        "--print-to-pdf=$pdfPath",
        $fileUri
    )
    $proc = Start-Process -FilePath $browserExe -ArgumentList $argsList -Wait -PassThru -WindowStyle Hidden
    if (-not (Test-Path $pdfPath)) {
        throw "El proceso del navegador terminó con código $($proc.ExitCode) pero no generó $pdfPath"
    }
    Write-Host "PDF generado exitosamente: $pdfPath ($((Get-Item $pdfPath).Length) bytes)" -ForegroundColor Cyan
} finally {
    if (Test-Path $tempProfile) {
        Remove-Item $tempProfile -Recurse -Force -ErrorAction SilentlyContinue
    }
}
