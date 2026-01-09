const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const certDir = path.join(__dirname, 'certificates');

// Создаем директорию для сертификатов
if (!fs.existsSync(certDir)) {
  fs.mkdirSync(certDir);
}

console.log('🔐 Генерация самоподписанного SSL сертификата...\n');

const keyPath = path.join(certDir, 'localhost-key.pem');
const certPath = path.join(certDir, 'localhost.pem');

// Для Windows используем PowerShell скрипт для создания самоподписанного сертификата
if (os.platform() === 'win32') {
  try {
    console.log('Используем PowerShell для создания сертификата...');
    
    const psScript = path.join(__dirname, 'generate-cert.ps1');
    
    // Запускаем PowerShell скрипт
    execSync(`powershell -ExecutionPolicy Bypass -File "${psScript}"`, {
      stdio: 'inherit',
      cwd: __dirname
    });
    
    // Проверяем, что файлы созданы
    if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
      console.log('\n✅ Сертификат успешно создан через PowerShell!');
      console.log('📝 Сертификаты сохранены в:', certDir);
      console.log('\n⚠️  Внимание: Это самоподписанный сертификат.');
      console.log('   Браузер покажет предупреждение о безопасности.');
      console.log('   Это нормально для разработки - просто примите сертификат.');
      process.exit(0);
    } else {
      throw new Error('Файлы сертификатов не были созданы');
    }
  } catch (error) {
    console.error('❌ Ошибка при создании сертификата через PowerShell:', error.message);
    console.log('\nПробуем альтернативный метод...\n');
  }
}

// Альтернативный метод: используем openssl через команду (если доступен)
try {
  console.log('Попытка использовать OpenSSL...');
  execSync('openssl version', { stdio: 'ignore' });
  
  console.log('✅ OpenSSL найден! Создание сертификата...');
  
  // Создаем конфигурационный файл для OpenSSL
  const opensslConfig = `
[req]
default_bits = 2048
prompt = no
default_md = sha256
distinguished_name = dn
x509_extensions = v3_req

[dn]
C=RU
ST=Moscow
L=Moscow
O=Development
CN=localhost

[v3_req]
basicConstraints = CA:FALSE
keyUsage = nonRepudiation, digitalSignature, keyEncipherment
subjectAltName = @alt_names

[alt_names]
DNS.1 = localhost
DNS.2 = *.localhost
IP.1 = 127.0.0.1
IP.2 = ::1
`;
  
  const configPath = path.join(certDir, 'openssl.conf');
  fs.writeFileSync(configPath, opensslConfig);
  
  // Генерируем приватный ключ
  execSync(`openssl genrsa -out "${keyPath}" 2048`, { stdio: 'inherit' });
  
  // Генерируем самоподписанный сертификат
  execSync(`openssl req -new -x509 -key "${keyPath}" -out "${certPath}" -days 365 -config "${configPath}" -extensions v3_req`, {
    stdio: 'inherit'
  });
  
  // Удаляем временный конфиг
  fs.unlinkSync(configPath);
  
  console.log('\n✅ Самоподписанный сертификат успешно создан!');
  console.log('📝 Сертификаты сохранены в:', certDir);
  console.log('\n⚠️  Внимание: Браузер покажет предупреждение о безопасности.');
  console.log('   Это нормально для разработки. Просто примите сертификат.');
  process.exit(0);
} catch (error) {
  console.log('⚠️  OpenSSL не найден.\n');
}

console.log('\n📋 Ручная установка:');
console.log('\n1. Установите mkcert (рекомендуется):');
console.log('   Windows: choco install mkcert');
console.log('   или скачайте: https://github.com/FiloSottile/mkcert/releases');
console.log('   После установки запустите: mkcert -install');
console.log('   Затем: npm run generate-cert');
console.log('\n2. Установите OpenSSL:');
console.log('   Windows: winget install ShiningLight.OpenSSL');
console.log('   или: https://slproweb.com/products/Win32OpenSSL.html');
console.log('   После установки запустите: npm run generate-cert');
console.log('\n3. Используйте ngrok для быстрого HTTPS туннеля');
process.exit(1);
