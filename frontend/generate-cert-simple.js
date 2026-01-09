const selfsigned = require('selfsigned');
const fs = require('fs');
const path = require('path');

const certDir = path.join(__dirname, 'certificates');

// Создаем директорию для сертификатов
if (!fs.existsSync(certDir)) {
  fs.mkdirSync(certDir);
}

console.log('🔐 Генерация самоподписанного SSL сертификата...\n');

const attrs = [{ name: 'commonName', value: 'localhost' }];
const options = {
  keySize: 2048,
  days: 365,
  algorithm: 'sha256',
  extensions: [
    {
      name: 'basicConstraints',
      cA: false,
    },
    {
      name: 'keyUsage',
      keyEncipherment: true,
      digitalSignature: true,
    },
    {
      name: 'subjectAltName',
      altNames: [
        { type: 2, value: 'localhost' },
        { type: 2, value: '*.localhost' },
        { type: 7, ip: '127.0.0.1' },
        { type: 7, ip: '::1' },
      ],
    },
  ],
};

const pems = selfsigned.generate(attrs, options);

const keyPath = path.join(certDir, 'localhost-key.pem');
const certPath = path.join(certDir, 'localhost.pem');

// Библиотека возвращает объект с ключами private и cert
const privateKey = pems.private || pems.key;
const certificate = pems.cert || pems.certificate;

if (!privateKey || !certificate) {
  console.error('Ошибка: библиотека не вернула ожидаемые данные');
  console.log('Доступные ключи:', Object.keys(pems));
  console.log('Содержимое pems:', JSON.stringify(Object.keys(pems)));
  process.exit(1);
}

fs.writeFileSync(keyPath, privateKey);
fs.writeFileSync(certPath, certificate);

console.log('✅ Сертификат успешно создан!');
console.log('📝 Сертификаты сохранены в:', certDir);
console.log('\n⚠️  Внимание: Это самоподписанный сертификат.');
console.log('   Браузер покажет предупреждение о безопасности.');
console.log('   Это нормально для разработки - просто примите сертификат.');

