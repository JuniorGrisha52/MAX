:: ========================================
:: MAX MESSENGER - WINDOWS INSTALLATION
:: ========================================

@echo off
chcp 65001 >nul
cls

echo.
echo ╔════════════════════════════════════════════╗
echo ║   MAX MESSENGER - INSTALLATION WIZARD      ║
echo ║         (Windows Version)                  ║
echo ╚════════════════════════════════════════════╝
echo.

:: Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ Node.js не установлен
    echo.
    echo 📥 Пожалуйста, установите Node.js:
    echo    1. Перейдите на https://nodejs.org
    echo    2. Скачайте версию LTS (рекомендуется)
    echo    3. Запустите установщик и следуйте инструкциям
    echo    4. Перезагрузите компьютер
    echo    5. Откройте CMD снова и запустите этот файл
    echo.
    pause
    exit /b 1
)

echo ✅ Node.js найден:
node --version
echo.

:: Check if npm is installed
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo ❌ npm не установлен
    echo.
    pause
    exit /b 1
)

echo ✅ npm найден:
npm --version
echo.

:: Install dependencies
echo 📦 Установка зависимостей...
echo    (это может занять несколько минут)
echo.
call npm install

if %errorlevel% neq 0 (
    echo.
    echo ❌ Ошибка при установке зависимостей
    echo.
    pause
    exit /b 1
)

echo.
echo ✅ Зависимости установлены успешно
echo.

:: Create .env file if it doesn't exist
if not exist .env (
    echo 🔧 Создание файла конфигурации .env...
    (
        echo PORT=3000
        echo JWT_SECRET=your-secret-key-change-in-production-%random%
        echo NODE_ENV=development
        echo DATABASE_URL=./maxmessenger.db
    ) > .env
    echo ✅ Файл .env создан
) else (
    echo ✅ Файл .env уже существует
)

echo.
echo ╔════════════════════════════════════════════╗
echo ║   УСТАНОВКА ЗАВЕРШЕНА                      ║
echo ╚════════════════════════════════════════════╝
echo.

echo 🚀 СЛЕДУЮЩИЕ ШАГИ:
echo.
echo    1️⃣  Для запуска сервера выполните:
echo       npm start
echo.
echo    2️⃣  Откройте в браузере:
echo       http://localhost:3000
echo.
echo    3️⃣  Для входа используйте:
echo       - Логин: любое имя пользователя
echo       - Пароль: любой пароль (минимум 6 символов)
echo.
echo    4️⃣  Для разработки с горячей перезагрузкой:
echo       npm run dev
echo.

echo ❓ ПОЛЕЗНЫЕ КОМАНДЫ:
echo.
echo    npm start           - Запустить сервер
echo    npm run dev         - Запуск с автоперезагрузкой
echo    npm install         - Установить зависимости
echo    npm update          - Обновить зависимости
echo.

echo 📋 СИСТЕМНЫЕ ТРЕБОВАНИЯ:
echo.
echo    ✓ Node.js 14.0 или выше
echo    ✓ npm 6.0 или выше
echo    ✓ Браузер с поддержкой ES6
echo    ✓ 100 МБ свободного места на диске
echo    ✓ Интернет соединение (для загрузки пакетов)
echo.

echo 🐛 РЕШЕНИЕ ПРОБЛЕМ:
echo.
echo    Проблема: "npm не найден"
echo    Решение: Переустановите Node.js и перезагрузитесь
echo.
echo    Проблема: Порт 3000 уже используется
echo    Решение: Измените PORT в .env файле
echo.
echo    Проблема: Ошибка при установке пакетов
echo    Решение: Запустите "npm install" еще раз
echo.

echo 📚 ДОКУМЕНТАЦИЯ:
echo.
echo    README.md          - Основная документация
echo    API_DOCUMENTATION  - Документация API
echo    QUICKSTART.js      - Быстрый старт
echo    utilities.js       - Дополнительные утилиты
echo.

echo 📞 СВЯЗЬ:
echo.
echo    Вопросы: https://github.com/yourusername/max-messenger
echo    Email: support@maxmessenger.com
echo.

pause
