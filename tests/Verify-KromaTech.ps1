param([string]$Section = "Data")
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot

if ($Section -eq "Data" -or $Section -eq "All") {
    $dataFile = Join-Path $root "data\products.js"
    if (-not (Test-Path $dataFile)) { throw "Missing data/products.js" }
    $content = Get-Content $dataFile -Raw -Encoding UTF8
    if ($content -notmatch "593991893166") { throw "Missing new WhatsApp number 593991893166" }
    if ($content -match "593963689114|96 368 9114") { throw "Old WhatsApp number still present in data/products.js" }
    $origMatches = ([regex]::Matches($content, "100%\s+original", [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)).Count
    if ($origMatches -lt 6) { throw "Expected at least 6 '100% original' mentions in data/products.js, found $origMatches" }

    $expected = @(
        @{ id="apple-earpods-lightning"; price="49.99"; cents=4999 },
        @{ id="apple-earpods-usbc"; price="49.99"; cents=4999 },
        @{ id="apple-cargador-40w-60w"; price="65.00"; cents=6500 },
        @{ id="apple-cable-60w-1m"; price="36.00"; cents=3600 },
        @{ id="jbl-wave-beam-2-white"; price="95.00"; cents=9500 },
        @{ id="redmi-buds-8-lite"; price="48.00"; cents=4800 }
    )
    foreach ($item in $expected) {
        if ($content -notmatch [regex]::Escape($item.id)) { throw "Missing product ID: $($item.id)" }
        if ($content -notmatch [regex]::Escape("`$$($item.price)")) { throw "Missing formatted price `$$($item.price) for $($item.id)" }
        if ($content -notmatch "priceCents:\s*$($item.cents)") { throw "Missing priceCents $($item.cents) for $($item.id)" }
    }
    Write-Host "PASS: Data & Pricing verified (6 products)" -ForegroundColor Green
}

if ($Section -eq "Images" -or $Section -eq "All") {
    $ids = @(
        "apple-earpods-lightning",
        "apple-earpods-usbc",
        "apple-cargador-40w-60w",
        "apple-cable-60w-1m",
        "jbl-wave-beam-2-white",
        "redmi-buds-8-lite"
    )
    foreach ($id in $ids) {
        $imgPath = Join-Path $root "assets\catalogo-disponible\$id.jpg"
        if (-not (Test-Path $imgPath)) { throw "Missing product image: $imgPath" }
        if ((Get-Item $imgPath).Length -lt 1024) { throw "Image file too small: $imgPath" }
    }
    Write-Host "PASS: All 6 product images verified" -ForegroundColor Green
}

if ($Section -eq "Logic" -or $Section -eq "All") {
    $appFile = Join-Path $root "js\app.js"
    if (-not (Test-Path $appFile)) { throw "Missing js/app.js" }
    $js = Get-Content $appFile -Raw -Encoding UTF8

    foreach ($fn in @("normalizeText","formatUsdFromCents","filterProducts","loadCart","saveCart","updateCartItem","calculateCartSummary","buildSingleProductWhatsAppUrl","buildCartWhatsAppUrl")) {
        if ($js -notmatch "function\s+$fn") { throw "Missing function $fn in js/app.js" }
    }
    if ($js -notmatch "normalize\(['""]NFD['""]\)") { throw "Missing NFD diacritic normalization in search" }
    if ($js -notmatch "try\s*\{[\s\S]*?localStorage") { throw "localStorage access must be wrapped in try/catch for file:// safety" }
    if ($js -notmatch "encodeURIComponent") { throw "WhatsApp text must use encodeURIComponent" }
    if ($js -notmatch "priceCents") { throw "Cart total must compute using integer priceCents" }
    if ($js -notmatch "593991893166") { throw "Missing fallback WhatsApp number 593991893166 in js/app.js" }
    if ($js -match "593963689114") { throw "Old WhatsApp number still present in js/app.js" }
    if ($js -notmatch "100% Original") { throw "Missing '100% Original' badge in renderCatalog()" }
    if ($js -notmatch "\+\s*envío") { throw "Missing '+ envío' label in js/app.js" }
    if ($js -notmatch "original-tag" -or $js -notmatch "price-shipping") { throw "Missing .original-tag or .price-shipping markup in js/app.js" }
    if ($js -match "js-print-catalog") { throw "Unused .js-print-catalog listener must be removed from js/app.js" }
    Write-Host "PASS: Order builder & catalog logic verified" -ForegroundColor Green
}

if ($Section -eq "Markup" -or $Section -eq "All") {
    $htmlFile = Join-Path $root "index.html"
    $cssFile = Join-Path $root "styles.css"
    if (-not (Test-Path $htmlFile)) { throw "Missing index.html" }
    if (-not (Test-Path $cssFile)) { throw "Missing styles.css" }

    $html = Get-Content $htmlFile -Raw -Encoding UTF8
    $css = Get-Content $cssFile -Raw -Encoding UTF8

    if ($html -notmatch "af3bdc1c-c3e8-469c-b8ae-d3e10cf5b790\.jpg") { throw "Logo not linked in index.html" }
    if ($html -notmatch "WhatsApp%20Video%202026-11-08%20at%2012\.16\.11%20PM\.mp4") { throw "Hero video not linked with URL-encoded spaces" }
    if ($html -notmatch "WhatsApp%20Video%202026-11-08%20at%2012\.16\.11%20PM%20\(1\)\.mp4") { throw "Second video not linked in index.html" }
    if ($html -notmatch "Catalogo-KromaTech\.pdf") { throw "Downloadable PDF catalog link missing in index.html" }
    if ($html -notmatch "593991893166") { throw "New WhatsApp number 593991893166 missing in index.html" }
    if ($html -match "593963689114|96 368 9114") { throw "Old WhatsApp number still present in index.html" }
    $btnMatches = [regex]::Matches($html, '<(a|button)\b[^>]*class="[^"]*\b(btn|floating-wpp-btn)\b[^"]*"[^>]*>([\s\S]*?)</\1>')
    foreach ($m in $btnMatches) {
        if ($m.Groups[3].Value -match "0991893166|99\s*189\s*3166|593991893166") {
            throw "Phone number must not be visible inside web button: $($m.Groups[3].Value.Trim())"
        }
    }
    $restrCount = ([regex]::Matches($html, "Se aplican restricciones\.")).Count
    if ($restrCount -lt 3) { throw "Expected 'Se aplican restricciones.' in at least 3 web locations (catalog, cart, footer), found $restrCount" }
    if ($html -notmatch "\+\s*envío") { throw "Missing '+ envío' text in index.html" }
    $ldOrig = ([regex]::Matches($html, '"description"\s*:\s*"[^"]*100%\s+original[^"]*"', [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)).Count
    if ($ldOrig -lt 6) { throw "Expected all 6 JSON-LD Product descriptions to mention '100% original', found $ldOrig" }
    foreach ($asset in @("styles\.css\?v=4", "data/products\.js\?v=4", "js/app\.js\?v=4")) {
        if ($html -notmatch $asset) { throw "Missing cache-busted ?v=4 reference for $asset" }
    }
    $pdfLinkCount = ([regex]::Matches($html, 'href="Catalogo-KromaTech\.pdf"')).Count
    if ($pdfLinkCount -ne 2) { throw "Expected exactly 2 PDF catalog links (header + hero), found $pdfLinkCount" }
    $wppLinkCount = ([regex]::Matches($html, 'href="https://wa\.me/593991893166')).Count
    if ($wppLinkCount -ne 2) { throw "Expected exactly 2 WhatsApp links in index.html (floating + cart submit), found $wppLinkCount" }
    if ($html -notmatch 'id="cart-send-whatsapp"' -or $html -notmatch 'class="floating-wpp-btn"') { throw "Missing required WhatsApp controls (#cart-send-whatsapp or .floating-wpp-btn)" }
    if ($html -match 'js-print-catalog') { throw "Redundant print button (.js-print-catalog) must be removed from index.html" }
    if ($html -match 'href="#contacto"') { throw "Nav link #contacto must be removed now that footer has no contact buttons" }

    foreach ($forbidden in @("143430cf-8b57","434e9fe4-3206","55b87324-0f7e","9dd2e760-bed2")) {
        if ($html -match $forbidden) { throw "Forbidden reference screenshot $forbidden found in index.html" }
    }
    foreach ($cls in @("\.product-category-row", "\.original-tag", "\.price-shipping", "\.restrictions-note")) {
        if ($css -notmatch $cls) { throw "Missing CSS selector $cls in styles.css" }
    }
    if ($css -notmatch "\.catalog-meta-bar\s*\{[^}]*flex-wrap:\s*wrap") { throw ".catalog-meta-bar must allow flex-wrap on narrow mobile screens" }
    if ($css -notmatch "\.qty-pill\s*\{[^}]*white-space:\s*nowrap") { throw ".qty-pill must prevent wrapping with white-space: nowrap" }
    if ($css -notmatch "@media\s+print") { throw "Missing @media print rules in styles.css" }
    Write-Host "PASS: HTML & CSS verified" -ForegroundColor Green
}

if ($Section -eq "Pdf" -or $Section -eq "All") {
    $printHtmlPath = Join-Path $root "catalogo-print.html"
    $dispHtmlPath = Join-Path $root "catalogo-disponible.html"
    if (-not (Test-Path $printHtmlPath)) { throw "Missing catalogo-print.html" }
    if (-not (Test-Path $dispHtmlPath)) { throw "Missing catalogo-disponible.html" }
    $printHtml = Get-Content $printHtmlPath -Raw -Encoding UTF8
    $dispHtml = Get-Content $dispHtmlPath -Raw -Encoding UTF8
    if ($printHtml -ne $dispHtml) { throw "catalogo-print.html and catalogo-disponible.html are out of sync" }
    if ($printHtml -notmatch "593991893166") { throw "Missing 593991893166 in catalogo-print.html" }
    if ($printHtml -match "593963689114|96 368 9114") { throw "Old WhatsApp number still present in catalogo-print.html" }
    $pdfOrigBadges = ([regex]::Matches($printHtml, "✓\s*100%\s*Original")).Count
    if ($pdfOrigBadges -lt 6) { throw "Expected 6 '✓ 100% Original' badges in catalogo-print.html, found $pdfOrigBadges" }
    $pdfOrigDescs = ([regex]::Matches($printHtml, '<p class="card-desc">[^<]*100%\s+original', [System.Text.RegularExpressions.RegexOptions]::IgnoreCase)).Count
    if ($pdfOrigDescs -lt 6) { throw "Expected all 6 PDF product descriptions to detail '100% original', found $pdfOrigDescs" }
    $pdfShipping = ([regex]::Matches($printHtml, 'class="card-shipping">\+\s*envío')).Count
    if ($pdfShipping -lt 6) { throw "Expected 6 '+ envío' price tags in catalogo-print.html, found $pdfShipping" }
    if ($printHtml -notmatch "Se aplican restricciones\.") { throw "Missing 'Se aplican restricciones.' in catalogo-print.html" }

    $pdfFile = Join-Path $root "Catalogo-KromaTech.pdf"
    $dispPdf = Join-Path $root "Catalogo-KromaTech-Disponible.pdf"
    if (-not (Test-Path $pdfFile)) { throw "Missing Catalogo-KromaTech.pdf" }
    if (-not (Test-Path $dispPdf)) { throw "Missing Catalogo-KromaTech-Disponible.pdf" }
    if ((Get-FileHash $pdfFile).Hash -ne (Get-FileHash $dispPdf).Hash) { throw "Catalogo-KromaTech.pdf and Catalogo-KromaTech-Disponible.pdf differ" }
    $item = Get-Item $pdfFile
    if ($item.Length -lt 10240) { throw "Catalogo-KromaTech.pdf is unexpectedly small ($($item.Length) bytes)" }
    $bytes = [System.IO.File]::ReadAllBytes($pdfFile)
    $header = [System.Text.Encoding]::ASCII.GetString($bytes, 0, 4)
    if ($header -ne "%PDF") { throw "Invalid PDF header: $header" }
    $pdfText = [System.Text.Encoding]::GetEncoding("ISO-8859-1").GetString($bytes)
    $pageCount = ([regex]::Matches($pdfText, "/Type\s*/Page\b")).Count
    if ($pageCount -ne 1) { throw "Expected Catalogo-KromaTech.pdf to have exactly 1 A4 page, detected $pageCount pages" }
    Write-Host "PASS: Catalogo-KromaTech.pdf verified ($($item.Length) bytes, $pageCount page)" -ForegroundColor Green
}
