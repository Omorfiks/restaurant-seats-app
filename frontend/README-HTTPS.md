# Настройка HTTPS для разработки

## Рекомендуемый способ: mkcert

### Шаг 1: Установите mkcert

**Windows:**
```powershell
# Через Chocolatey
choco install mkcert

# Или скачайте с GitHub
# https://github.com/FiloSottile/mkcert/releases
# Добавьте mkcert.exe в PATH
```

**Mac:**
```bash
brew install mkcert
```

**Linux:**
Следуйте инструкциям: https://github.com/FiloSottile/mkcert

### Шаг 2: Установите локальный CA
```bash
mkcert -install
```

### Шаг 3: Создайте сертификаты
```bash
cd restaurant-seats-app/frontend
mkdir certificates
cd certificates
mkcert -key-file localhost-key.pem -cert-file localhost.pem localhost 127.0.0.1 ::1
```

### Шаг 4: Запустите сервер
```bash
cd ..
npm run dev
```

Сервер будет доступен по адресу: **https://localhost:3000**

## Альтернатива: ngrok (быстро, но URL меняется)

1. Установите ngrok: https://ngrok.com/download
2. Запустите frontend: `npm run dev:http`
3. В другом терминале: `ngrok http 3000`
4. Используйте HTTPS URL от ngrok

## Доступ с телефона

1. Узнайте IP компьютера:
   ```powershell
   ipconfig | findstr IPv4
   ```

2. Откройте на телефоне (в той же Wi-Fi сети):
   ```
   https://ВАШ_IP:3000
   ```

3. Примите предупреждение о безопасности (это нормально для самоподписанных сертификатов)

## Структура файлов

После настройки у вас должна быть структура:
```
frontend/
├── certificates/
│   ├── localhost-key.pem
│   └── localhost.pem
├── server.js
└── package.json
```


