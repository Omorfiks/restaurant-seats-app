$ErrorActionPreference = "Stop"

$certDir = Join-Path $PSScriptRoot "certificates"
if (-not (Test-Path $certDir)) {
    New-Item -ItemType Directory -Path $certDir | Out-Null
}

$keyPath = Join-Path $certDir "localhost-key.pem"
$certPath = Join-Path $certDir "localhost.pem"

Write-Host "Создание самоподписанного сертификата..."

try {
    # Создаем самоподписанный сертификат
    $cert = New-SelfSignedCertificate -DnsName "localhost","*.localhost","127.0.0.1" -CertStoreLocation "cert:\CurrentUser\My" -KeyAlgorithm RSA -KeyLength 2048 -NotAfter (Get-Date).AddYears(1) -FriendlyName "Localhost Development Certificate"
    
    if ($null -eq $cert) {
        throw "Не удалось создать сертификат"
    }
    
    # Экспортируем сертификат в PEM формате
    $certBytes = $cert.Export([System.Security.Cryptography.X509Certificates.X509ContentType]::Cert)
    $certBase64 = [System.Convert]::ToBase64String($certBytes, [System.Base64FormattingOptions]::InsertLineBreaks)
    $certPem = "-----BEGIN CERTIFICATE-----`r`n" + $certBase64 + "`r`n-----END CERTIFICATE-----"
    [System.IO.File]::WriteAllText($certPath, $certPem, [System.Text.Encoding]::UTF8)
    
    # Экспортируем приватный ключ
    $rsa = [System.Security.Cryptography.X509Certificates.RSACertificateExtensions]::GetRSAPrivateKey($cert)
    if ($null -eq $rsa) {
        throw "Не удалось получить приватный ключ"
    }
    
    $keyBytes = $rsa.ExportRSAPrivateKey()
    $keyBase64 = [System.Convert]::ToBase64String($keyBytes, [System.Base64FormattingOptions]::InsertLineBreaks)
    $keyPem = "-----BEGIN RSA PRIVATE KEY-----`r`n" + $keyBase64 + "`r`n-----END RSA PRIVATE KEY-----"
    [System.IO.File]::WriteAllText($keyPath, $keyPem, [System.Text.Encoding]::UTF8)
    
    # Удаляем сертификат из хранилища
    $store = New-Object System.Security.Cryptography.X509Certificates.X509Store([System.Security.Cryptography.X509Certificates.StoreName]::My, [System.Security.Cryptography.X509Certificates.StoreLocation]::CurrentUser)
    $store.Open([System.Security.Cryptography.X509Certificates.OpenFlags]::ReadWrite)
    $store.Remove($cert) | Out-Null
    $store.Close()
    
    Write-Host "Сертификат успешно создан!"
    Write-Host "Сертификаты сохранены в: $certDir"
} catch {
    Write-Host "Ошибка: $_" -ForegroundColor Red
    exit 1
}
