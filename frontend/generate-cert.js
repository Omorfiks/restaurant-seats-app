const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const certDir = path.join(__dirname, 'certificates');

// Создаем директорию для сертификатов
if (!fs.existsSync(certDir)) {
  fs.mkdirSync(certDir);
}

console.log('🔐 Генерация SSL сертификата для HTTPS...\n');

// Сначала пробуем использовать mkcert (лучший вариант)
try {
  console.log('Попытка использовать mkcert...');
  execSync('mkcert -version', { stdio: 'ignore' });
  
  console.log('✅ mkcert найден! Создание сертификата...');
  const keyPath = path.join(certDir, 'localhost-key.pem');
  const certPath = path.join(certDir, 'localhost.pem');
  
  // Генерируем сертификат для localhost и всех IP адресов
  execSync(`mkcert -key-file "${keyPath}" -cert-file "${certPath}" localhost 127.0.0.1 ::1`, {
    stdio: 'inherit',
    cwd: certDir
  });
  
  console.log('\n✅ Сертификат успешно создан с помощью mkcert!');
  console.log('📝 Сертификаты сохранены в:', certDir);
  process.exit(0);
} catch (error) {
  console.log('⚠️  mkcert не найден, пробуем альтернативные методы...\n');
  
  // Если mkcert не найден, пробуем использовать Node.js решение
  try {
    console.log('Используем встроенный генератор (selfsigned)...');
    require('./generate-cert-simple.js');
    process.exit(0);
  } catch (nodeError) {
    console.log('⚠️  Встроенный генератор не сработал, пробуем OpenSSL...\n');
  }
}

// Если mkcert не найден, пробуем OpenSSL
try {
  execSync('openssl version', { stdio: 'ignore' });
  
  console.log('✅ OpenSSL найден! Создание самоподписанного сертификата...');
  
  const keyPath = path.join(certDir, 'localhost-key.pem');
  const certPath = path.join(certDir, 'localhost.pem');
  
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
  console.log('⚠️  Внимание: Браузер покажет предупреждение о безопасности.');
  console.log('   Это нормально для разработки. Просто примите сертификат.');
  console.log('📝 Сертификаты сохранены в:', certDir);
  process.exit(0);
} catch (error) {
  console.error('\n❌ Ошибка: Не удалось создать сертификат автоматически.\n');
  console.log('📋 Варианты решения:');
  console.log('\n1. Установите mkcert (рекомендуется):');
  console.log('   Windows: choco install mkcert');
  console.log('   или скачайте: https://github.com/FiloSottile/mkcert/releases');
  console.log('   Mac: brew install mkcert');
  console.log('   Linux: следуйте инструкциям на https://github.com/FiloSottile/mkcert');
  console.log('\n2. Установите OpenSSL:');
  console.log('   Windows: https://slproweb.com/products/Win32OpenSSL.html');
  console.log('   Mac: brew install openssl');
  console.log('   Linux: sudo apt-get install openssl');
  console.log('\n3. Используйте ngrok для быстрого HTTPS туннеля');
  process.exit(1);
}

