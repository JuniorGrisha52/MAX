// ========================================
// MAX MESSENGER - ADVANCED UTILITIES
// Дополнительные функции и утилиты
// ========================================

/**
 * SYSTEM STATUS & MONITORING
 * Система мониторинга состояния приложения
 */

const SystemMonitor = {
    stats: {
        totalMessages: 0,
        totalUsers: 0,
        totalGroups: 0,
        averageResponseTime: 0,
        errors: 0,
        lastError: null
    },

    /**
     * Логирование ошибок
     */
    logError: function(error, context = '') {
        this.stats.errors++;
        this.stats.lastError = {
            message: error.message || error,
            context: context,
            timestamp: new Date().toISOString()
        };
        console.error(`[ERROR] ${context}:`, error);
    },

    /**
     * Получить статистику
     */
    getStats: function() {
        return {
            ...this.stats,
            uptime: process.uptime ? process.uptime() : 'N/A'
        };
    },

    /**
     * Сбросить статистику
     */
    resetStats: function() {
        this.stats = {
            totalMessages: 0,
            totalUsers: 0,
            totalGroups: 0,
            averageResponseTime: 0,
            errors: 0,
            lastError: null
        };
    }
};

/**
 * MESSAGE ENCRYPTION
 * Шифрование сообщений (базовое)
 */

const MessageEncryption = {
    /**
     * Простое шифрование ROT13
     */
    encrypt: function(message) {
        return message.replace(/[a-zA-Z]/g, function(c) {
            return String.fromCharCode(
                (c <= 'Z' ? 90 : 122) >= (c = c.charCodeAt(0) + 13) ? c : c - 26
            );
        });
    },

    /**
     * Простое дешифрование ROT13
     */
    decrypt: function(message) {
        return this.encrypt(message); // ROT13 симметрично
    },

    /**
     * Base64 кодирование
     */
    encodeBase64: function(message) {
        if (typeof btoa === 'undefined') {
            // Node.js
            return Buffer.from(message).toString('base64');
        }
        // Browser
        return btoa(unescape(encodeURIComponent(message)));
    },

    /**
     * Base64 декодирование
     */
    decodeBase64: function(encoded) {
        if (typeof atob === 'undefined') {
            // Node.js
            return Buffer.from(encoded, 'base64').toString('utf-8');
        }
        // Browser
        return decodeURIComponent(escape(atob(encoded)));
    }
};

/**
 * MESSAGE FORMATTER
 * Форматирование сообщений
 */

const MessageFormatter = {
    /**
     * Преобразовать URL в ссылки
     */
    linkify: function(text) {
        const urlRegex = /(https?:\/\/[^\s]+)/g;
        return text.replace(urlRegex, '<a href="$1" target="_blank">$1</a>');
    },

    /**
     * Преобразовать @mention
     */
    parseMentions: function(text) {
        return text.replace(/@([a-zA-Z0-9_]+)/g, '<span class="mention">@$1</span>');
    },

    /**
     * Преобразовать #hashtag
     */
    parseHashtags: function(text) {
        return text.replace(/#([a-zA-Z0-9_]+)/g, '<span class="hashtag">#$1</span>');
    },

    /**
     * Markdown форматирование (базовое)
     */
    parseMarkdown: function(text) {
        // **bold**
        text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
        // *italic*
        text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');
        // `code`
        text = text.replace(/`(.*?)`/g, '<code>$1</code>');
        return text;
    },

    /**
     * Форматировать время
     */
    formatTimestamp: function(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleString('ru-RU', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
    },

    /**
     * Получить относительное время (например: "5 минут назад")
     */
    getRelativeTime: function(timestamp) {
        const now = new Date();
        const date = new Date(timestamp);
        const seconds = Math.floor((now - date) / 1000);

        const units = [
            { name: 'год', seconds: 31536000 },
            { name: 'месяц', seconds: 2592000 },
            { name: 'день', seconds: 86400 },
            { name: 'час', seconds: 3600 },
            { name: 'минуту', seconds: 60 }
        ];

        for (let unit of units) {
            const count = Math.floor(seconds / unit.seconds);
            if (count >= 1) {
                return `${count} ${unit.name} назад`;
            }
        }

        return 'только что';
    }
};

/**
 * DATA EXPORT & IMPORT
 * Экспорт и импорт данных
 */

const DataManager = {
    /**
     * Экспортировать чаты в JSON
     */
    exportChatsToJSON: async function() {
        const chats = await apiRequest('/chats');
        const dataStr = JSON.stringify(chats, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
        
        const exportFileDefaultName = `max_chats_${new Date().toISOString().split('T')[0]}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    },

    /**
     * Экспортировать контакты в JSON
     */
    exportContactsToJSON: async function() {
        const contacts = await apiRequest('/contacts');
        const dataStr = JSON.stringify(contacts, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
        
        const exportFileDefaultName = `max_contacts_${new Date().toISOString().split('T')[0]}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    },

    /**
     * Экспортировать сообщения в CSV
     */
    exportMessagesToCSV: async function(participantId) {
        const result = await apiRequest(`/messages/${participantId}`);
        if (!result || !result.messages) return;

        const messages = result.messages;
        const csv = [
            ['От', 'Кому', 'Сообщение', 'Время', 'Прочитано'].join(','),
            ...messages.map(msg => [
                `"${msg.senderName}"`,
                `"${msg.recipientName}"`,
                `"${msg.content.replace(/"/g, '""')}"`,
                msg.createdAt,
                msg.isRead ? 'Да' : 'Нет'
            ].join(','))
        ].join('\n');

        const dataUri = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
        const exportFileDefaultName = `max_messages_${new Date().toISOString().split('T')[0]}.csv`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    },

    /**
     * Создать резервную копию всех данных
     */
    createBackup: async function() {
        const chats = await apiRequest('/chats');
        const contacts = await apiRequest('/contacts');
        const groups = await apiRequest('/groups');

        const backup = {
            version: '1.0',
            createdAt: new Date().toISOString(),
            data: {
                chats: chats.chats,
                contacts: contacts.contacts,
                groups: groups.groups
            }
        };

        const dataStr = JSON.stringify(backup, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
        
        const exportFileDefaultName = `max_backup_${new Date().toISOString().split('T')[0]}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
    }
};

/**
 * PERFORMANCE MONITORING
 * Мониторинг производительности
 */

const PerformanceMonitor = {
    timers: {},

    /**
     * Начать измерение времени
     */
    startTimer: function(label) {
        this.timers[label] = performance.now();
    },

    /**
     * Завершить измерение
     */
    endTimer: function(label) {
        if (!this.timers[label]) {
            console.warn(`Timer "${label}" not found`);
            return;
        }
        const duration = performance.now() - this.timers[label];
        console.log(`[PERFORMANCE] ${label}: ${duration.toFixed(2)}ms`);
        delete this.timers[label];
        return duration;
    },

    /**
     * Получить информацию о памяти (если доступна)
     */
    getMemoryInfo: function() {
        if (performance.memory) {
            return {
                usedJSHeapSize: (performance.memory.usedJSHeapSize / 1048576).toFixed(2) + ' MB',
                totalJSHeapSize: (performance.memory.totalJSHeapSize / 1048576).toFixed(2) + ' MB',
                jsHeapSizeLimit: (performance.memory.jsHeapSizeLimit / 1048576).toFixed(2) + ' MB'
            };
        }
        return 'Memory API not available';
    },

    /**
     * Получить метрики навигации
     */
    getNavigationTiming: function() {
        if (performance.timing) {
            const timing = performance.timing;
            return {
                pageLoadTime: timing.loadEventEnd - timing.navigationStart,
                connectTime: timing.responseEnd - timing.requestStart,
                renderTime: timing.domInteractive - timing.domLoading,
                domReadyTime: timing.domContentLoadedEventEnd - timing.navigationStart
            };
        }
        return 'Navigation Timing not available';
    }
};

/**
 * FORM VALIDATION
 * Валидация форм
 */

const FormValidator = {
    /**
     * Валидировать имя пользователя
     */
    validateUsername: function(username) {
        const errors = [];
        if (username.length < 3) {
            errors.push('Логин должен быть минимум 3 символа');
        }
        if (!/^[a-zA-Z0-9_]+$/.test(username)) {
            errors.push('Логин может содержать только буквы, цифры и подчеркивание');
        }
        return { valid: errors.length === 0, errors };
    },

    /**
     * Валидировать email
     */
    validateEmail: function(email) {
        const errors = [];
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!re.test(email)) {
            errors.push('Некорректный email адрес');
        }
        return { valid: errors.length === 0, errors };
    },

    /**
     * Валидировать пароль
     */
    validatePassword: function(password) {
        const errors = [];
        if (password.length < 6) {
            errors.push('Пароль должен быть минимум 6 символов');
        }
        if (!/[a-z]/.test(password)) {
            errors.push('Пароль должен содержать строчные буквы');
        }
        if (!/[A-Z]/.test(password)) {
            errors.push('Пароль должен содержать прописные буквы');
        }
        if (!/[0-9]/.test(password)) {
            errors.push('Пароль должен содержать цифры');
        }
        return { valid: errors.length === 0, errors };
    },

    /**
     * Валидировать все поле одновременно
     */
    validateAll: function(data) {
        const result = {
            valid: true,
            errors: {}
        };

        if (data.username) {
            const usernameValidation = this.validateUsername(data.username);
            if (!usernameValidation.valid) {
                result.valid = false;
                result.errors.username = usernameValidation.errors;
            }
        }

        if (data.email) {
            const emailValidation = this.validateEmail(data.email);
            if (!emailValidation.valid) {
                result.valid = false;
                result.errors.email = emailValidation.errors;
            }
        }

        if (data.password) {
            const passwordValidation = this.validatePassword(data.password);
            if (!passwordValidation.valid) {
                result.valid = false;
                result.errors.password = passwordValidation.errors;
            }
        }

        return result;
    }
};

/**
 * CACHING SYSTEM
 * Система кеширования
 */

const CacheManager = {
    cache: {},
    ttl: {}, // Time to live

    /**
     * Установить значение в кеш
     */
    set: function(key, value, ttlSeconds = null) {
        this.cache[key] = value;
        if (ttlSeconds) {
            this.ttl[key] = Date.now() + (ttlSeconds * 1000);
        }
    },

    /**
     * Получить значение из кеша
     */
    get: function(key) {
        if (this.ttl[key] && Date.now() > this.ttl[key]) {
            delete this.cache[key];
            delete this.ttl[key];
            return null;
        }
        return this.cache[key] || null;
    },

    /**
     * Очистить кеш
     */
    clear: function(key = null) {
        if (key) {
            delete this.cache[key];
            delete this.ttl[key];
        } else {
            this.cache = {};
            this.ttl = {};
        }
    },

    /**
     * Получить размер кеша
     */
    getSize: function() {
        return Object.keys(this.cache).length;
    }
};

/**
 * NOTIFICATION QUEUE
 * Очередь уведомлений
 */

const NotificationQueue = {
    queue: [],
    processing: false,
    maxRetries: 3,

    /**
     * Добавить уведомление в очередь
     */
    add: function(notification) {
        this.queue.push({
            ...notification,
            retries: 0,
            timestamp: Date.now()
        });
        this.process();
    },

    /**
     * Обработать очередь
     */
    process: async function() {
        if (this.processing || this.queue.length === 0) return;

        this.processing = true;

        while (this.queue.length > 0) {
            const notification = this.queue.shift();

            try {
                await this.send(notification);
            } catch (error) {
                if (notification.retries < this.maxRetries) {
                    notification.retries++;
                    this.queue.push(notification);
                } else {
                    console.error('Notification failed after retries:', notification);
                }
            }
        }

        this.processing = false;
    },

    /**
     * Отправить уведомление
     */
    send: async function(notification) {
        // Здесь можно добавить логику отправки
        showNotification(notification.message, notification.type);
        return Promise.resolve();
    }
};

/**
 * RATE LIMITER
 * Ограничитель частоты запросов
 */

const RateLimiter = {
    requests: {},
    limits: {
        sendMessage: { max: 10, window: 10000 }, // 10 сообщений за 10 секунд
        searchUsers: { max: 20, window: 60000 }, // 20 поисков за 60 секунд
        updateProfile: { max: 5, window: 60000 } // 5 обновлений за 60 секунд
    },

    /**
     * Проверить, разрешено ли действие
     */
    isAllowed: function(action) {
        const limit = this.limits[action];
        if (!limit) return true;

        const now = Date.now();
        if (!this.requests[action]) {
            this.requests[action] = [];
        }

        // Удалить старые запросы
        this.requests[action] = this.requests[action].filter(
            timestamp => now - timestamp < limit.window
        );

        if (this.requests[action].length < limit.max) {
            this.requests[action].push(now);
            return true;
        }

        return false;
    },

    /**
     * Получить количество оставшихся запросов
     */
    getRemaining: function(action) {
        const limit = this.limits[action];
        if (!limit) return null;

        const count = this.requests[action] ? this.requests[action].length : 0;
        return limit.max - count;
    }
};

/**
 * KEYBOARD SHORTCUTS
 * Горячие клавиши
 */

const KeyboardShortcuts = {
    shortcuts: {},

    /**
     * Зарегистрировать комбинацию клавиш
     */
    register: function(combination, callback) {
        this.shortcuts[combination] = callback;
    },

    /**
     * Инициализировать обработчик
     */
    init: function() {
        document.addEventListener('keydown', (e) => {
            const ctrl = e.ctrlKey || e.metaKey;
            const shift = e.shiftKey;
            const alt = e.altKey;

            // Ctrl+S: Отправить сообщение
            if (ctrl && e.key === 's') {
                e.preventDefault();
                sendMessage();
            }

            // Ctrl+K: Поиск
            if (ctrl && e.key === 'k') {
                e.preventDefault();
                document.getElementById('searchInput').focus();
            }

            // Ctrl+P: Профиль
            if (ctrl && e.key === 'p') {
                e.preventDefault();
                openProfileModal();
            }

            // Esc: Закрыть модаль
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal.active').forEach(modal => {
                    modal.classList.remove('active');
                });
            }
        });
    }
};

// Инициализировать горячие клавиши при загрузке
if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', () => {
        KeyboardShortcuts.init();
    });
}

/**
 * ANALYTICS TRACKER
 * Трекер аналитики
 */

const Analytics = {
    events: [],
    userId: null,

    /**
     * Инициализировать трекер
     */
    init: function(userId) {
        this.userId = userId;
    },

    /**
     * Отследить событие
     */
    trackEvent: function(eventName, eventData = {}) {
        const event = {
            name: eventName,
            userId: this.userId,
            timestamp: new Date().toISOString(),
            data: eventData,
            userAgent: navigator.userAgent,
            url: window.location.href
        };

        this.events.push(event);
        console.log('[ANALYTICS]', event);

        // Отправить на сервер если есть API
        if (this.events.length >= 10) {
            this.flush();
        }
    },

    /**
     * Отправить события на сервер
     */
    flush: async function() {
        if (this.events.length === 0) return;

        try {
            // await apiRequest('/analytics/events', 'POST', { events: this.events });
            console.log('Analytics flushed:', this.events.length, 'events');
            this.events = [];
        } catch (error) {
            console.error('Analytics flush error:', error);
        }
    }
};

console.log('MAX Messenger Advanced Utilities loaded!');
