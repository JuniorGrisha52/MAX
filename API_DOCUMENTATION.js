// ========================================
// MAX MESSENGER - API DOCUMENTATION
// Полная документация всех API endpoints
// ========================================

/**
 * BASE URL: http://localhost:3000/api
 * Authentication: Bearer token в заголовке Authorization
 * Content-Type: application/json
 */

// ========================================
// AUTHENTICATION ENDPOINTS
// ========================================

/**
 * POST /auth/register
 * Регистрация нового пользователя
 * 
 * @param {string} username - Уникальное имя пользователя (минимум 3 символа)
 * @param {string} email - Email адрес (должен быть уникальным)
 * @param {string} fullName - Полное имя пользователя
 * @param {string} password - Пароль (минимум 6 символов)
 * 
 * @returns {object}
 *   - message: "User registered successfully"
 *   - userId: число (ID нового пользователя)
 * 
 * @example
 * POST /auth/register
 * {
 *   "username": "maxuser",
 *   "email": "max@example.com",
 *   "fullName": "Максим Иванов",
 *   "password": "Password123"
 * }
 * 
 * Response (201):
 * {
 *   "message": "User registered successfully",
 *   "userId": 1
 * }
 */

/**
 * POST /auth/login
 * Вход в систему и получение JWT токена
 * 
 * @param {string} username - Имя пользователя
 * @param {string} password - Пароль
 * 
 * @returns {object}
 *   - token: JWT токен для аутентификации
 *   - user: объект с информацией пользователя
 * 
 * @example
 * POST /auth/login
 * {
 *   "username": "maxuser",
 *   "password": "Password123"
 * }
 * 
 * Response (200):
 * {
 *   "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
 *   "user": {
 *     "id": 1,
 *     "username": "maxuser",
 *     "email": "max@example.com",
 *     "fullName": "Максим Иванов",
 *     "onlineStatus": "online"
 *   }
 * }
 */

// ========================================
// USER ENDPOINTS
// ========================================

/**
 * GET /users/profile
 * Получить профиль текущего пользователя
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @returns {object}
 *   - id: число
 *   - username: строка
 *   - email: строка
 *   - fullName: строка
 *   - avatar: строка (URL)
 *   - status: строка (статус пользователя)
 *   - onlineStatus: строка (online|away|dnd|offline)
 * 
 * @example
 * GET /users/profile
 * 
 * Response (200):
 * {
 *   "id": 1,
 *   "username": "maxuser",
 *   "email": "max@example.com",
 *   "fullName": "Максим Иванов",
 *   "avatar": "https://...",
 *   "status": "Программист",
 *   "onlineStatus": "online"
 * }
 */

/**
 * PUT /users/profile
 * Обновить профиль пользователя
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @param {string} [status] - Новый статус
 * @param {string} [onlineStatus] - Новый онлайн статус
 * @param {string} [avatar] - URL аватара
 * @param {string} [fullName] - Новое полное имя
 * 
 * @returns {object}
 *   - message: "Profile updated"
 *   - user: обновленный объект пользователя
 * 
 * @example
 * PUT /users/profile
 * {
 *   "status": "На работе",
 *   "onlineStatus": "online",
 *   "fullName": "Максим Иванович Иванов"
 * }
 * 
 * Response (200):
 * {
 *   "message": "Profile updated",
 *   "user": { ... }
 * }
 */

/**
 * PUT /users/status
 * Обновить статус онлайна
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @param {string} onlineStatus - online|away|dnd|offline
 * 
 * @returns {object}
 *   - message: "Status updated"
 * 
 * @example
 * PUT /users/status
 * {
 *   "onlineStatus": "away"
 * }
 */

/**
 * GET /users/online-status
 * Получить список онлайн пользователей
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @returns {object}
 *   - onlineUsers: массив ID онлайн пользователей
 * 
 * @example
 * GET /users/online-status
 * 
 * Response (200):
 * {
 *   "onlineUsers": [1, 3, 5, 7]
 * }
 */

/**
 * GET /users/search?q=maxim
 * Поиск пользователей
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @param {string} q - Поисковый запрос (минимум 2 символа)
 * 
 * @returns {object}
 *   - users: массив найденных пользователей
 * 
 * @example
 * GET /users/search?q=maxim
 * 
 * Response (200):
 * {
 *   "users": [
 *     {
 *       "id": 2,
 *       "username": "maxim_developer",
 *       "email": "maxim@example.com",
 *       "fullName": "Максим Разработчик",
 *       "onlineStatus": "online"
 *     }
 *   ]
 * }
 */

/**
 * DELETE /users/account
 * Удалить аккаунт и все связанные данные
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @returns {object}
 *   - message: "Account deleted"
 * 
 * @example
 * DELETE /users/account
 * 
 * Response (200):
 * {
 *   "message": "Account deleted"
 * }
 */

// ========================================
// MESSAGE ENDPOINTS
// ========================================

/**
 * GET /messages/:participantId
 * Получить сообщения с конкретным пользователем
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @param {number} participantId - ID другого пользователя
 * 
 * @returns {object}
 *   - messages: массив сообщений
 * 
 * @example
 * GET /messages/2
 * 
 * Response (200):
 * {
 *   "messages": [
 *     {
 *       "id": 1,
 *       "senderId": 1,
 *       "recipientId": 2,
 *       "content": "Привет!",
 *       "isRead": true,
 *       "createdAt": "2024-01-13T12:00:00Z",
 *       "senderName": "maxuser"
 *     }
 *   ]
 * }
 */

/**
 * POST /messages/:participantId
 * Отправить сообщение пользователю
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @param {number} participantId - ID получателя
 * @param {string} content - Текст сообщения
 * 
 * @returns {object}
 *   - message: созданное сообщение
 * 
 * @example
 * POST /messages/2
 * {
 *   "content": "Привет, как дела?"
 * }
 * 
 * Response (201):
 * {
 *   "message": {
 *     "id": 2,
 *     "senderId": 1,
 *     "recipientId": 2,
 *     "content": "Привет, как дела?",
 *     "isRead": false,
 *     "createdAt": "2024-01-13T12:05:00Z"
 *   }
 * }
 */

/**
 * POST /messages/:participantId/read
 * Отметить сообщения как прочитанные
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @param {number} participantId - ID пользователя
 * 
 * @returns {object}
 *   - message: "Messages marked as read"
 * 
 * @example
 * POST /messages/2/read
 * 
 * Response (200):
 * {
 *   "message": "Messages marked as read"
 * }
 */

// ========================================
// CHAT ENDPOINTS
// ========================================

/**
 * GET /chats
 * Получить список чатов текущего пользователя
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @returns {object}
 *   - chats: массив чатов
 * 
 * @example
 * GET /chats
 * 
 * Response (200):
 * {
 *   "chats": [
 *     {
 *       "id": 1,
 *       "participantId": 2,
 *       "participantName": "Иван Петров",
 *       "lastMessage": "Привет!",
 *       "lastMessageTime": "2024-01-13T12:00:00Z",
 *       "unreadCount": 0
 *     }
 *   ]
 * }
 */

/**
 * POST /chats
 * Создать новый чат или получить существующий
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @param {number} participantId - ID участника
 * 
 * @returns {object}
 *   - chat: объект чата
 * 
 * @example
 * POST /chats
 * {
 *   "participantId": 2
 * }
 */

// ========================================
// CONTACT ENDPOINTS
// ========================================

/**
 * GET /contacts
 * Получить список контактов
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @returns {object}
 *   - contacts: массив контактов
 * 
 * @example
 * GET /contacts
 * 
 * Response (200):
 * {
 *   "contacts": [
 *     {
 *       "id": 2,
 *       "username": "ivan_petrov",
 *       "email": "ivan@example.com",
 *       "fullName": "Иван Петров",
 *       "onlineStatus": "online"
 *     }
 *   ]
 * }
 */

/**
 * POST /contacts
 * Добавить контакт
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @param {number} userId - ID пользователя для добавления
 * 
 * @returns {object}
 *   - message: "Contact added"
 * 
 * @example
 * POST /contacts
 * {
 *   "userId": 3
 * }
 */

/**
 * DELETE /contacts/:contactId
 * Удалить контакт
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @param {number} contactId - ID контакта для удаления
 * 
 * @returns {object}
 *   - message: "Contact removed"
 * 
 * @example
 * DELETE /contacts/3
 */

// ========================================
// GROUP ENDPOINTS
// ========================================

/**
 * GET /groups
 * Получить все группы пользователя
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @returns {object}
 *   - groups: массив групп
 * 
 * @example
 * GET /groups
 * 
 * Response (200):
 * {
 *   "groups": [
 *     {
 *       "id": 1,
 *       "name": "Наша команда",
 *       "description": "Группа для работы",
 *       "avatar": "https://...",
 *       "memberCount": 5,
 *       "lastMessage": "Отличная работа!",
 *       "lastMessageTime": "2024-01-13T12:00:00Z"
 *     }
 *   ]
 * }
 */

/**
 * POST /groups
 * Создать новую группу
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @param {string} name - Название группы
 * @param {array<number>} memberIds - ID участников
 * @param {string} [description] - Описание группы
 * 
 * @returns {object}
 *   - group: созданная группа
 * 
 * @example
 * POST /groups
 * {
 *   "name": "Разработчики",
 *   "description": "Команда разработчиков",
 *   "memberIds": [2, 3, 4]
 * }
 * 
 * Response (201):
 * {
 *   "group": {
 *     "id": 1,
 *     "name": "Разработчики",
 *     "description": "Команда разработчиков",
 *     "creatorId": 1,
 *     "createdAt": "2024-01-13T12:00:00Z"
 *   }
 * }
 */

/**
 * GET /groups/:groupId/messages
 * Получить сообщения группы
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @param {number} groupId - ID группы
 * 
 * @returns {object}
 *   - messages: массив сообщений
 * 
 * @example
 * GET /groups/1/messages
 */

/**
 * POST /groups/:groupId/messages
 * Отправить сообщение в группу
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @param {number} groupId - ID группы
 * @param {string} content - Текст сообщения
 * 
 * @returns {object}
 *   - message: созданное сообщение
 * 
 * @example
 * POST /groups/1/messages
 * {
 *   "content": "Привет, команда!"
 * }
 */

/**
 * GET /groups/:groupId/members
 * Получить участников группы
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @param {number} groupId - ID группы
 * 
 * @returns {object}
 *   - members: массив участников
 * 
 * @example
 * GET /groups/1/members
 * 
 * Response (200):
 * {
 *   "members": [
 *     {
 *       "id": 1,
 *       "username": "maxuser",
 *       "fullName": "Максим Иванов",
 *       "role": "admin",
 *       "onlineStatus": "online"
 *     },
 *     {
 *       "id": 2,
 *       "username": "ivan_petrov",
 *       "fullName": "Иван Петров",
 *       "role": "member",
 *       "onlineStatus": "offline"
 *     }
 *   ]
 * }
 */

/**
 * POST /groups/:groupId/leave
 * Покинуть группу
 * 
 * Headers: Authorization: Bearer <token>
 * 
 * @param {number} groupId - ID группы
 * 
 * @returns {object}
 *   - message: "Left group"
 * 
 * @example
 * POST /groups/1/leave
 */

// ========================================
// ERROR RESPONSES
// ========================================

/**
 * 400 Bad Request
 * {
 *   "error": "Missing required fields"
 * }
 */

/**
 * 401 Unauthorized
 * {
 *   "error": "No token provided"
 * }
 * или
 * {
 *   "error": "Invalid token"
 * }
 */

/**
 * 403 Forbidden
 * {
 *   "error": "Not a member of this group"
 * }
 */

/**
 * 404 Not Found
 * {
 *   "error": "User not found"
 * }
 */

/**
 * 409 Conflict
 * {
 *   "error": "Username or email already exists"
 * }
 */

/**
 * 500 Internal Server Error
 * {
 *   "error": "Internal server error"
 * }
 */

// ========================================
// RESPONSE STATUS CODES
// ========================================

/**
 * 200 OK - Успешный запрос
 * 201 Created - Ресурс успешно создан
 * 204 No Content - Успешный запрос без тела ответа
 * 400 Bad Request - Неверные параметры запроса
 * 401 Unauthorized - Требуется аутентификация
 * 403 Forbidden - Доступ запрещен
 * 404 Not Found - Ресурс не найден
 * 409 Conflict - Конфликт (например, дублирование)
 * 500 Internal Server Error - Ошибка сервера
 */

// ========================================
// AUTHENTICATION HEADER FORMAT
// ========================================

/**
 * Все запросы, требующие аутентификации, должны включать:
 * 
 * Authorization: Bearer <JWT_TOKEN>
 * 
 * Где <JWT_TOKEN> - токен, полученный при входе
 * 
 * Пример:
 * Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOjEsImlhdCI6MTcwNTA4ODAwMH0.abc123
 */

// ========================================
// REQUEST EXAMPLES WITH CURL
// ========================================

/**
 * Регистрация:
 * curl -X POST http://localhost:3000/api/auth/register \
 *   -H "Content-Type: application/json" \
 *   -d '{
 *     "username": "maxuser",
 *     "email": "max@example.com",
 *     "fullName": "Максим Иванов",
 *     "password": "Password123"
 *   }'
 */

/**
 * Вход:
 * curl -X POST http://localhost:3000/api/auth/login \
 *   -H "Content-Type: application/json" \
 *   -d '{
 *     "username": "maxuser",
 *     "password": "Password123"
 *   }'
 */

/**
 * Получить контакты:
 * curl -X GET http://localhost:3000/api/contacts \
 *   -H "Authorization: Bearer <TOKEN>"
 */

/**
 * Отправить сообщение:
 * curl -X POST http://localhost:3000/api/messages/2 \
 *   -H "Authorization: Bearer <TOKEN>" \
 *   -H "Content-Type: application/json" \
 *   -d '{
 *     "content": "Привет!"
 *   }'
 */

console.log('MAX Messenger API Documentation loaded!');
