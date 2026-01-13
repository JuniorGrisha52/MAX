#!/bin/bash

# ========================================
# MAX MESSENGER - INSTALLATION & SETUP
# ========================================

echo "╔════════════════════════════════════════════╗"
echo "║   MAX MESSENGER - INSTALLATION WIZARD      ║"
echo "╚════════════════════════════════════════════╝"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js не установлен"
    echo "📥 Пожалуйста, установите Node.js с https://nodejs.org"
    echo "   Требуется версия 14.0 или выше"
    exit 1
fi

echo "✅ Node.js найден:"
node --version

# Check npm
if ! command -v npm &> /dev/null; then
    echo "❌ npm не установлен"
    exit 1
fi

echo "✅ npm найден:"
npm --version
echo ""

# Install dependencies
echo "📦 Установка зависимостей..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Ошибка при установке зависимостей"
    exit 1
fi

echo "✅ Зависимости установлены"
echo ""

# Create .env file if it doesn't exist
if [ ! -f .env ]; then
    echo "🔧 Создание файла конфигурации .env..."
    cat > .env << EOF
PORT=3000
JWT_SECRET=your-secret-key-change-in-production-$(date +%s)
NODE_ENV=development
DATABASE_URL=./maxmessenger.db
EOF
    echo "✅ Файл .env создан"
else
    echo "✅ Файл .env уже существует"
fi

echo ""
echo "╔════════════════════════════════════════════╗"
echo "║   УСТАНОВКА ЗАВЕРШЕНА                      ║"
echo "╚════════════════════════════════════════════╝"
echo ""
echo "🚀 Для запуска сервера выполните:"
echo "   npm start"
echo ""
echo "💻 Откройте в браузере:"
echo "   http://localhost:3000"
echo ""
echo "📝 Для развития с горячей перезагрузкой:"
echo "   npm run dev"
echo ""
