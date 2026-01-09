@echo off
setlocal enabledelayedexpansion

echo ========================================
echo   Restaurant Seats - Development Server
echo ========================================
echo.

set IP=192.168.60.238

echo IP адрес: %IP%
echo.
echo Frontend будет доступен по адресу:
echo   http://%IP%:3000
echo.
echo Backend будет доступен по адресу:
echo   http://%IP%:3001
echo.
echo ========================================
echo.

REM Проверяем наличие node_modules
if not exist "node_modules" (
    echo Установка зависимостей корневого проекта...
    call npm install
)

if not exist "backend\node_modules" (
    echo Установка зависимостей backend...
    cd backend
    call npm install
    cd ..
)

if not exist "frontend\node_modules" (
    echo Установка зависимостей frontend...
    cd frontend
    call npm install
    cd ..
)

echo.
echo Запуск серверов...
echo.

REM Создаем .env файлы если их нет
if not exist "backend\.env" (
    echo Создание backend\.env...
    (
        echo DATABASE_URL=file:./dev.sqlite
        echo JWT_SECRET=dev_change_me_dev_change_me
        echo PORT=3001
        echo FRONTEND_ORIGIN=http://%IP%:3000
    ) > backend\.env
) else (
    echo Обновление backend\.env...
    powershell -Command "(Get-Content backend\.env) -replace 'FRONTEND_ORIGIN=.*', 'FRONTEND_ORIGIN=http://%IP%:3000' | Set-Content backend\.env"
)

if not exist "frontend\.env.local" (
    echo Создание frontend\.env.local...
    (
        echo NEXT_PUBLIC_API_URL=http://%IP%:3001
    ) > frontend\.env.local
) else (
    echo Обновление frontend\.env.local...
    powershell -Command "(Get-Content frontend\.env.local) -replace 'NEXT_PUBLIC_API_URL=.*', 'NEXT_PUBLIC_API_URL=http://%IP%:3001' | Set-Content frontend\.env.local"
)

echo.
echo Запуск backend и frontend...
echo.

REM Запускаем оба сервера
start "Backend Server" cmd /k "cd backend && npm run dev"
timeout /t 2 /nobreak >nul
start "Frontend Server" cmd /k "cd frontend && npm run dev:http"

echo.
echo ========================================
echo   Серверы запущены!
echo ========================================
echo.
echo Откройте в браузере:
echo   http://localhost:3000
echo.
echo На телефоне (в той же Wi-Fi сети):
echo   http://%IP%:3000
echo.
echo Нажмите любую клавишу для остановки серверов...
pause >nul

