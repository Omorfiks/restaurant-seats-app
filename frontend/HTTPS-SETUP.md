# Настройка HTTPS для разработки

## Быстрый способ (рекомендуется)

### Вариант 1: Использовать mkcert (лучший вариант)

1. Установите mkcert:
   ```bash
   # Windows (через Chocolatey)
   choco install mkcert
   
   # Или скачайте с GitHub
   # https://github.com/FiloSottile/mkcert/releases
   ```

2. Установите локальный CA:
   ```bash
   mkcert -install
   ```

3. Создайте сертификаты:
   ```bash
   cd restaurant-seats-app/frontend
   mkdir certificates
   cd certificates
   mkcert localhost 127.0.0.1 ::1
   ```
   
   Переименуйте файлы:
   - `localhost+2-key.pem` → `localhost-key.pem`
   - `localhost+2.pem` → `localhost.pem`

4. Запустите сервер:
   ```bash
   npm run dev
   ```

### Вариант 2: Использовать ngrok (самый быстрый)

1. Установите ngrok: https://ngrok.com/download

2. Запустите frontend:
   ```bash
   npm run dev:http
   ```

3. В другом терминале запустите ngrok:
   ```bash
   ngrok http 3000
   ```

4. Используйте HTTPS URL от ngrok

## Использование

После настройки сертификатов запустите:

```bash
npm run dev
```

Сервер будет доступен по адресу: `https://localhost:3000`

⚠️ **Важно:** При первом подключении браузер покажет предупреждение о безопасности. Это нормально для самоподписанных сертификатов. Просто примите сертификат.

## Для доступа с телефона

1. Узнайте IP адрес компьютера:
   ```powershell
   ipconfig | findstr IPv4
   ```

2. Откройте на телефоне:
   ```
   https://ВАШ_IP:3000
   ```

3. Примите предупреждение о безопасности в браузере телефона


