const { createServer } = require('https');
const { parse } = require('url');
const next = require('next');
const fs = require('fs');
const path = require('path');

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOSTNAME || '0.0.0.0';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

// Путь к сертификатам
const certDir = path.join(__dirname, 'certificates');
const keyPath = path.join(certDir, 'localhost-key.pem');
const certPath = path.join(certDir, 'localhost.pem');

// Проверяем наличие сертификатов
if (!fs.existsSync(keyPath) || !fs.existsSync(certPath)) {
  console.error('❌ Сертификаты не найдены!');
  console.log('\n📋 Для настройки HTTPS следуйте инструкциям:');
  console.log('   1. Установите mkcert: choco install mkcert');
  console.log('   2. Установите CA: mkcert -install');
  console.log('   3. Создайте сертификаты:');
  console.log('      mkdir certificates');
  console.log('      cd certificates');
  console.log('      mkcert -key-file localhost-key.pem -cert-file localhost.pem localhost 127.0.0.1 ::1');
  console.log('\n📖 Подробные инструкции: README-HTTPS.md');
  console.log('\n💡 Альтернатива: используйте npm run dev:http для HTTP режима');
  process.exit(1);
}

const httpsOptions = {
  key: fs.readFileSync(keyPath),
  cert: fs.readFileSync(certPath),
};

app.prepare().then(() => {
  createServer(httpsOptions, async (req, res) => {
    try {
      const parsedUrl = parse(req.url, true);
      await handle(req, res, parsedUrl);
    } catch (err) {
      console.error('Error occurred handling', req.url, err);
      res.statusCode = 500;
      res.end('internal server error');
    }
  }).listen(port, hostname, (err) => {
    if (err) throw err;
    console.log(`> Ready on https://${hostname === '0.0.0.0' ? 'localhost' : hostname}:${port}`);
    console.log(`> Network: https://<your-ip>:${port}`);
  });
});

