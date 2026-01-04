## Restaurant Seats MVP

Веб‑MVP для отображения **свободных посадочных мест** в заведениях “прямо сейчас”:

- **Клиент**: карта OpenStreetMap → заведения рядом → статус мест + кнопки Telegram/VK
- **Организация (оператор)**: логин/пароль → панель с `total` и `occupied_now` + кнопки `+/-`

### Требования

- Node.js 20+ (или 18+, но лучше 20)
- npm 9+

### Запуск

1) Установка зависимостей:

```bash
cd restaurant-seats-app
npm install
```

2) Поднять БД (SQLite) и засеять тестовыми данными:

```bash
npm run db:migrate
npm run db:seed
```

3) Запуск dev:

```bash
npm run dev
```

Если по какой-то причине параллельный запуск не сработает, можно в двух терминалах:

```bash
npm run dev:backend
```

и

```bash
npm run dev:frontend
```

### Адреса

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:3001`

### Доступ оператора (после seed)

- Email: `operator@demo.local`
- Password: `password123`

### Переменные окружения

Из-за ограничений workspace пример лежит в `backend/env.example` и `frontend/env.example`.
При желании скопируйте их в `.env` в соответствующих папках.


