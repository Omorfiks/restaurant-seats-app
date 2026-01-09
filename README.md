# Restaurant Seats App

Приложение для отслеживания свободных мест в ресторанах.

## Быстрый старт

### Установка зависимостей

```bash
npm run install:all
```

### Запуск для разработки

**Windows:**
```bash
# PowerShell (рекомендуется)
.\start-dev.ps1

# Или через командную строку
start-dev.bat

# Или через npm
npm run dev
```

**Mac/Linux:**
```bash
npm run dev
```

### Доступ с телефона

1. Убедитесь, что телефон подключен к той же Wi-Fi сети, что и компьютер

2. Узнайте IP адрес компьютера:
   ```bash
   npm run get-ip
   ```
   
   Или вручную:
   - Windows: `ipconfig | findstr IPv4`
   - Mac/Linux: `ifconfig` или `ip addr`

3. Откройте на телефоне:
   ```
   https://192.168.60.238:3000
   ```
   
   ⚠️ **Важно:** Браузер покажет предупреждение о безопасности (это нормально для самоподписанных сертификатов). Просто примите сертификат, чтобы продолжить.

## Структура проекта

- `backend/` - Fastify API сервер
- `frontend/` - Next.js веб-приложение
- `RestaurantSeatsMobile/` - React Native мобильное приложение

## Порты

- Frontend: `3000`
- Backend: `3001`

## Переменные окружения

### Backend (`backend/.env`)
```
DATABASE_URL=file:./dev.sqlite
JWT_SECRET=dev_change_me_dev_change_me
PORT=3001
FRONTEND_ORIGIN=https://192.168.60.238:3000
```

### Frontend (`frontend/.env.local`)
```
NEXT_PUBLIC_API_URL=http://192.168.60.238:3001
```

**Важно:** Если IP адрес изменился, обновите эти файлы или запустите скрипт `start-dev.ps1` / `start-dev.bat` заново.

## HTTPS для мобильных устройств

Для работы геолокации на мобильных устройствах требуется HTTPS. См. `frontend/README-HTTPS.md` для инструкций по настройке.

## Команды

- `npm run dev` - запустить оба сервера (backend + frontend)
- `npm run dev:backend` - запустить только backend
- `npm run dev:frontend` - запустить только frontend
- `npm run get-ip` - показать IP адрес компьютера
- `npm run install:all` - установить все зависимости
