$IP = "192.168.60.238"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Restaurant Seats - Development Server" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

Write-Host "IP address: $IP" -ForegroundColor Green
Write-Host ""
Write-Host "Frontend will be available at:" -ForegroundColor Yellow
Write-Host "  https://$IP:3000" -ForegroundColor White
Write-Host ""
Write-Host "Backend will be available at:" -ForegroundColor Yellow
Write-Host "  http://$IP:3001" -ForegroundColor White
Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Проверяем наличие node_modules
if (-not (Test-Path "node_modules")) {
    Write-Host "Installing root dependencies..." -ForegroundColor Yellow
    npm install
}

if (-not (Test-Path "backend\node_modules")) {
    Write-Host "Installing backend dependencies..." -ForegroundColor Yellow
    Set-Location backend
    npm install
    Set-Location ..
}

if (-not (Test-Path "frontend\node_modules")) {
    Write-Host "Installing frontend dependencies..." -ForegroundColor Yellow
    Set-Location frontend
    npm install
    Set-Location ..
}

Write-Host ""

# Проверяем наличие сертификатов для HTTPS
$certDir = "frontend\certificates"
$keyPath = "$certDir\localhost-key.pem"
$certPath = "$certDir\localhost.pem"

if (-not (Test-Path $keyPath) -or -not (Test-Path $certPath)) {
    Write-Host "SSL certificates not found!" -ForegroundColor Yellow
    Write-Host "Creating certificates..." -ForegroundColor Yellow
    
    # Создаем директорию для сертификатов
    if (-not (Test-Path $certDir)) {
        New-Item -ItemType Directory -Path $certDir | Out-Null
    }
    
    # Пробуем использовать mkcert
    $mkcertPath = Get-Command mkcert -ErrorAction SilentlyContinue
    if ($mkcertPath) {
        Write-Host "Using mkcert to create certificates..." -ForegroundColor Green
        Set-Location $certDir
        & mkcert -key-file localhost-key.pem -cert-file localhost.pem localhost 127.0.0.1 ::1 $IP
        Set-Location ..\..
        
        if (Test-Path $keyPath -and Test-Path $certPath) {
            Write-Host "Certificates created successfully!" -ForegroundColor Green
        } else {
            Write-Host "Failed to create certificates with mkcert" -ForegroundColor Red
            Write-Host "Please create certificates manually. See frontend/README-HTTPS.md" -ForegroundColor Yellow
            exit 1
        }
    } else {
        Write-Host "mkcert not found. Creating self-signed certificate..." -ForegroundColor Yellow
        
        # Создаем самоподписанный сертификат через PowerShell
        try {
            $cert = New-SelfSignedCertificate -DnsName "localhost","*.localhost","127.0.0.1",$IP -CertStoreLocation "cert:\CurrentUser\My" -KeyAlgorithm RSA -KeyLength 2048 -NotAfter (Get-Date).AddYears(1) -FriendlyName "Localhost Development Certificate"
            
            # Экспортируем сертификат
            $certBytes = $cert.Export([System.Security.Cryptography.X509Certificates.X509ContentType]::Cert)
            $certBase64 = [System.Convert]::ToBase64String($certBytes, [System.Base64FormattingOptions]::InsertLineBreaks)
            $certPem = "-----BEGIN CERTIFICATE-----`r`n" + $certBase64 + "`r`n-----END CERTIFICATE-----"
            [System.IO.File]::WriteAllText((Resolve-Path "frontend\$certPath"), $certPem, [System.Text.Encoding]::UTF8)
            
            # Экспортируем приватный ключ
            $rsa = [System.Security.Cryptography.X509Certificates.RSACertificateExtensions]::GetRSAPrivateKey($cert)
            $keyBytes = $rsa.ExportRSAPrivateKey()
            $keyBase64 = [System.Convert]::ToBase64String($keyBytes, [System.Base64FormattingOptions]::InsertLineBreaks)
            $keyPem = "-----BEGIN RSA PRIVATE KEY-----`r`n" + $keyBase64 + "`r`n-----END RSA PRIVATE KEY-----"
            [System.IO.File]::WriteAllText((Resolve-Path "frontend\$keyPath"), $keyPem, [System.Text.Encoding]::UTF8)
            
            # Удаляем сертификат из хранилища
            $store = New-Object System.Security.Cryptography.X509Certificates.X509Store([System.Security.Cryptography.X509Certificates.StoreName]::My, [System.Security.Cryptography.X509Certificates.StoreLocation]::CurrentUser)
            $store.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadWrite)
            $store.Remove($cert) | Out-Null
            $store.Close()
            
            Write-Host "Self-signed certificate created!" -ForegroundColor Green
            Write-Host "Note: Browser will show security warning. This is normal for self-signed certificates." -ForegroundColor Yellow
        } catch {
            Write-Host "Failed to create certificate: $_" -ForegroundColor Red
            Write-Host "Please install mkcert or create certificates manually. See frontend/README-HTTPS.md" -ForegroundColor Yellow
            exit 1
        }
    }
}

Write-Host ""

# Создаем или обновляем .env файлы
Write-Host "Configuring environment variables..." -ForegroundColor Yellow

$backendEnv = @"
DATABASE_URL=file:./dev.sqlite
JWT_SECRET=dev_change_me_dev_change_me
PORT=3001
FRONTEND_ORIGIN=https://$IP:3000
"@

$backendEnv | Out-File -FilePath "backend\.env" -Encoding utf8 -Force

$frontendEnv = "NEXT_PUBLIC_API_URL=http://$IP:3001"
$frontendEnv | Out-File -FilePath "frontend\.env.local" -Encoding utf8 -Force

Write-Host ""
Write-Host "Starting servers..." -ForegroundColor Green
Write-Host ""

# Запускаем оба сервера
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; npm run dev" -WindowStyle Normal
Start-Sleep -Seconds 2
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm run dev" -WindowStyle Normal

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Servers started!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Open in browser:" -ForegroundColor Yellow
Write-Host "  https://localhost:3000" -ForegroundColor White
Write-Host ""
Write-Host "On phone (same Wi-Fi network):" -ForegroundColor Yellow
Write-Host "  https://$IP:3000" -ForegroundColor White
Write-Host ""
Write-Host "Note: Browser/phone will show security warning for self-signed certificate." -ForegroundColor Yellow
Write-Host "This is normal - just accept the certificate to continue." -ForegroundColor Yellow
Write-Host ""
Write-Host "Servers are running in separate windows." -ForegroundColor Gray
Write-Host "Close those windows to stop the servers." -ForegroundColor Gray
