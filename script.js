// ========================================
// MAX MESSENGER - FRONTEND APPLICATION
// Real-time Chat Application
// ========================================

// ========================================
// GLOBAL STATE & CONFIGURATION
// ========================================

const API_URL = 'http://localhost:3000/api';
const SOCKET_URL = 'http://localhost:3000';

let currentUser = null;
let currentChat = null;
let socket = null;
let messagesCache = {};
let contactsCache = [];
let groupsCache = [];
let usersOnline = new Set();

// Emoji list for picker
const EMOJIS = [
    '😀', '😁', '😂', '😃', '😄', '😅', '😆', '😇',
    '😈', '😉', '😊', '😋', '😌', '😍', '😎', '😏',
    '😐', '😑', '😒', '😓', '😔', '😕', '😖', '😗',
    '😘', '😙', '😚', '😛', '😜', '😝', '😞', '😟',
    '👋', '👊', '👍', '👎', '👏', '🙌', '👐', '🤝',
    '💪', '🤞', '✌️', '🤟', '🤘', '👌', '🤌', '🤏',
    '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍',
    '🚀', '⚡', '💥', '✨', '🌟', '💫', '🎉', '🎊'
];

// ========================================
// UTILITY FUNCTIONS
// ========================================

/**
 * Show error notification
 */
function showError(message) {
    const errorDiv = document.getElementById('loginError') || document.getElementById('registerError');
    if (errorDiv) {
        errorDiv.classList.add('visible');
        errorDiv.textContent = message;
        setTimeout(() => {
            errorDiv.classList.remove('visible');
        }, 5000);
    }
    showNotification(message, 'error');
}

/**
 * Show success notification
 */
function showSuccess(message) {
    showNotification(message, 'success');
}

/**
 * Show info notification
 */
function showInfo(message) {
    showNotification(message, 'info');
}

/**
 * Show notification in notifications container
 */
function showNotification(message, type = 'info') {
    const container = document.getElementById('notificationsContainer');
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    const icons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-circle',
        info: 'fa-info-circle'
    };
    
    notification.innerHTML = `
        <i class="fas ${icons[type]}"></i>
        <span>${message}</span>
        <span class="notification-close">×</span>
    `;
    
    container.appendChild(notification);
    
    notification.querySelector('.notification-close').addEventListener('click', () => {
        notification.remove();
    });
    
    setTimeout(() => {
        notification.remove();
    }, 5000);
}

/**
 * Show toast message at bottom right
 */
function showToast(message) {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

/**
 * Get user initials from name
 */
function getInitials(name) {
    return name
        .split(' ')
        .slice(0, 2)
        .map(n => n[0])
        .join('')
        .toUpperCase();
}

/**
 * Format timestamp to readable time
 */
function formatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    
    // Same day
    if (date.toDateString() === now.toDateString()) {
        return date.toLocaleTimeString('ru-RU', {
            hour: '2-digit',
            minute: '2-digit'
        });
    }
    
    // Yesterday
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    if (date.toDateString() === yesterday.toDateString()) {
        return 'Вчера';
    }
    
    // This week
    if (now.getTime() - date.getTime() < 7 * 24 * 60 * 60 * 1000) {
        const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
        return days[date.getDay()];
    }
    
    // Other
    return date.toLocaleDateString('ru-RU');
}

/**
 * Validate email
 */
function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

/**
 * Check password strength
 */
function checkPasswordStrength(password) {
    let strength = 0;
    
    if (password.length >= 6) strength++;
    if (password.length >= 8) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[!@#$%^&*]/.test(password)) strength++;
    
    const strengths = ['weak', 'medium', 'strong'];
    return strengths[Math.min(strength - 1, 2)] || 'weak';
}

/**
 * Update password strength indicator
 */
function updatePasswordStrength() {
    const password = document.getElementById('registerPassword').value;
    const strengthDiv = document.getElementById('passwordStrength');
    
    if (!password) {
        strengthDiv.className = '';
        return;
    }
    
    const strength = checkPasswordStrength(password);
    strengthDiv.className = `password-strength ${strength}`;
}

/**
 * Make API request
 */
async function apiRequest(endpoint, method = 'GET', data = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('authToken')}`
        }
    };
    
    if (data) {
        options.body = JSON.stringify(data);
    }
    
    try {
        const response = await fetch(`${API_URL}${endpoint}`, options);
        const result = await response.json();
        
        if (!response.ok) {
            if (response.status === 401) {
                logout();
                return null;
            }
            throw new Error(result.error || 'API Error');
        }
        
        return result;
    } catch (error) {
        console.error('API Error:', error);
        showError(error.message);
        return null;
    }
}

/**
 * Switch between auth screens
 */
function switchAuthScreen(screenName) {
    document.querySelectorAll('.auth-screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(`${screenName}Screen`).classList.add('active');
}

/**
 * Show/hide loading spinner
 */
function setLoading(show) {
    const spinner = document.getElementById('loadingSpinner');
    if (show) {
        spinner.classList.remove('hidden');
    } else {
        spinner.classList.add('hidden');
    }
}

/**
 * Toggle theme
 */
function toggleTheme(theme) {
    const html = document.documentElement;
    
    if (theme === 'dark') {
        html.setAttribute('data-theme', 'dark');
        localStorage.setItem('theme', 'dark');
    } else if (theme === 'light') {
        html.removeAttribute('data-theme');
        localStorage.setItem('theme', 'light');
    } else {
        // Auto
        const isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        if (isDark) {
            html.setAttribute('data-theme', 'dark');
        } else {
            html.removeAttribute('data-theme');
        }
        localStorage.setItem('theme', 'auto');
    }
}

// ========================================
// AUTHENTICATION FUNCTIONS
// ========================================

/**
 * Register new user
 */
async function register(event) {
    event.preventDefault();
    
    const username = document.getElementById('registerUsername').value;
    const email = document.getElementById('registerEmail').value;
    const fullName = document.getElementById('registerFullName').value;
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;
    
    // Validation
    if (!username || username.length < 3) {
        showError('Логин должен быть минимум 3 символа');
        return;
    }
    
    if (!validateEmail(email)) {
        showError('Пожалуйста, введите корректный email');
        return;
    }
    
    if (!fullName) {
        showError('Пожалуйста, введите ваше имя');
        return;
    }
    
    if (password !== confirmPassword) {
        showError('Пароли не совпадают');
        return;
    }
    
    if (password.length < 6) {
        showError('Пароль должен быть минимум 6 символов');
        return;
    }
    
    setLoading(true);
    
    const result = await apiRequest('/auth/register', 'POST', {
        username,
        email,
        fullName,
        password
    });
    
    setLoading(false);
    
    if (result) {
        showSuccess('Регистрация успешна! Пожалуйста, войдите в систему.');
        switchAuthScreen('login');
        document.getElementById('loginForm').reset();
    }
}

/**
 * Login user
 */
async function login(event) {
    event.preventDefault();
    
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    
    if (!username || !password) {
        showError('Пожалуйста, заполните все поля');
        return;
    }
    
    setLoading(true);
    
    const result = await apiRequest('/auth/login', 'POST', {
        username,
        password
    });
    
    setLoading(false);
    
    if (result && result.token) {
        localStorage.setItem('authToken', result.token);
        localStorage.setItem('user', JSON.stringify(result.user));
        currentUser = result.user;
        
        showSuccess('Добро пожаловать!');
        showChatApp();
        initializeSocket();
        loadChats();
        loadContacts();
    }
}

/**
 * Logout user
 */
function logout() {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    currentUser = null;
    
    if (socket) {
        socket.disconnect();
    }
    
    document.getElementById('authContainer').classList.remove('hidden');
    document.getElementById('chatContainer').classList.add('hidden');
    document.getElementById('loginForm').reset();
    switchAuthScreen('login');
    showSuccess('Вы вышли из системы');
}

// ========================================
// UI FUNCTIONS
// ========================================

/**
 * Show chat app container
 */
function showChatApp() {
    document.getElementById('authContainer').classList.add('hidden');
    document.getElementById('chatContainer').classList.remove('hidden');
    
    // Update profile header
    const user = currentUser;
    document.getElementById('currentUserName').textContent = user.fullName;
    document.getElementById('profileInitials').textContent = getInitials(user.fullName);
    document.getElementById('profileUsername').textContent = user.username;
    document.getElementById('profileFullName').textContent = user.fullName;
    document.getElementById('profileEmail').textContent = user.email;
}

/**
 * Switch sidebar content tab
 */
function setupTabSwitching() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tabName = btn.getAttribute('data-tab');
            
            // Update active tab button
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Update active content
            document.querySelectorAll('.sidebar-content').forEach(content => {
                content.classList.remove('active');
            });
            document.querySelector(`[data-content="${tabName}"]`).classList.add('active');
        });
    });
}

/**
 * Setup modal functionality
 */
function setupModals() {
    // Close buttons
    document.querySelectorAll('.close-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modalId = btn.getAttribute('data-modal');
            const modal = document.getElementById(modalId);
            modal.classList.remove('active');
        });
    });
    
    // Modal buttons with data-modal attribute
    document.querySelectorAll('button[data-modal]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modalId = btn.getAttribute('data-modal');
            const modal = document.getElementById(modalId);
            modal.classList.remove('active');
        });
    });
    
    // Close modal on backdrop click
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('active');
            }
        });
    });
}

/**
 * Open modal
 */
function openModal(modalId) {
    document.getElementById(modalId).classList.add('active');
}

/**
 * Close modal
 */
function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('active');
}

// ========================================
// CHAT FUNCTIONS
// ========================================

/**
 * Load all chats
 */
async function loadChats() {
    const result = await apiRequest('/chats');
    
    if (result && result.chats) {
        messagesCache = {};
        renderChatsList(result.chats);
    }
}

/**
 * Render chats list
 */
function renderChatsList(chats) {
    const chatsList = document.getElementById('chatsList');
    const emptyChats = document.getElementById('emptyChats');
    
    chatsList.innerHTML = '';
    
    if (chats.length === 0) {
        emptyChats.style.display = 'flex';
        return;
    }
    
    emptyChats.style.display = 'none';
    
    chats.forEach(chat => {
        const chatItem = document.createElement('div');
        chatItem.className = `chat-item ${currentChat && currentChat.id === chat.id ? 'active' : ''}`;
        
        const isOnline = usersOnline.has(chat.participantId);
        const lastMessage = chat.lastMessage ? chat.lastMessage.substring(0, 50) : 'Нет сообщений';
        const unreadBadge = chat.unreadCount > 0 ? `<div class="chat-item-badge">${chat.unreadCount}</div>` : '';
        
        chatItem.innerHTML = `
            <div class="chat-avatar">
                <span>${getInitials(chat.participantName)}</span>
            </div>
            <div class="chat-item-info">
                <div class="chat-item-name">${chat.participantName}</div>
                <div class="chat-item-preview">${lastMessage}</div>
            </div>
            <div class="chat-item-time">${formatTime(chat.lastMessageTime)}</div>
            ${unreadBadge}
        `;
        
        chatItem.addEventListener('click', () => {
            selectChat(chat);
        });
        
        chatsList.appendChild(chatItem);
    });
}

/**
 * Select and open a chat
 */
async function selectChat(chat) {
    currentChat = chat;
    
    // Update UI
    document.querySelectorAll('.chat-item').forEach(item => {
        item.classList.remove('active');
    });
    event.currentTarget.classList.add('active');
    
    // Update chat header
    document.getElementById('chatTitle').textContent = chat.participantName;
    document.getElementById('chatAvatarText').textContent = getInitials(chat.participantName);
    document.getElementById('chatStatus').textContent = usersOnline.has(chat.participantId) ? 'Online' : 'Offline';
    document.querySelector('.status-dot').className = `status-dot ${usersOnline.has(chat.participantId) ? 'online' : 'offline'}`;
    
    // Load messages
    await loadMessages(chat.participantId);
    
    // Mark as read
    await apiRequest(`/messages/${chat.participantId}/read`, 'POST');
}

/**
 * Load messages for a chat
 */
async function loadMessages(participantId) {
    const result = await apiRequest(`/messages/${participantId}`);
    
    if (result && result.messages) {
        messagesCache[participantId] = result.messages;
        renderMessages(result.messages);
    }
}

/**
 * Render messages in chat
 */
function renderMessages(messages) {
    const container = document.getElementById('messagesContainer');
    
    if (!currentChat) {
        container.innerHTML = `
            <div class="empty-chat-state">
                <i class="fas fa-handshake"></i>
                <h3>Добро пожаловать в MAX Messenger!</h3>
                <p>Выберите контакт или чат, чтобы начать общение</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = '';
    
    if (messages.length === 0) {
        container.innerHTML = `
            <div class="empty-chat-state">
                <i class="fas fa-envelope-open"></i>
                <h3>Пока сообщений нет</h3>
                <p>Начните разговор с ${currentChat.participantName}</p>
            </div>
        `;
        return;
    }
    
    messages.forEach((msg, index) => {
        const message = document.createElement('div');
        const isSent = msg.senderId === currentUser.id;
        message.className = `message ${isSent ? 'sent' : 'received'}`;
        
        const prevMsg = index > 0 ? messages[index - 1] : null;
        const showAvatar = !prevMsg || prevMsg.senderId !== msg.senderId;
        
        let content = msg.content;
        if (msg.content.startsWith('http')) {
            if (msg.content.match(/\.(jpg|jpeg|png|gif)$/i)) {
                content = `<img src="${msg.content}" class="message-image" alt="Image">`;
            } else {
                content = `<div class="message-file">
                    <i class="fas fa-file"></i>
                    <span>${msg.content.split('/').pop()}</span>
                </div>`;
            }
        }
        
        message.innerHTML = `
            ${showAvatar && !isSent ? `<div class="message-avatar"><span>${getInitials(msg.senderName)}</span></div>` : ''}
            <div class="message-content">
                ${content.startsWith('<') ? content : `<div class="message-bubble">${content}</div>`}
                <div class="message-time">${formatTime(msg.timestamp)}</div>
            </div>
        `;
        
        container.appendChild(message);
    });
    
    // Scroll to bottom
    container.scrollTop = container.scrollHeight;
}

/**
 * Send message
 */
async function sendMessage() {
    if (!currentChat) {
        showError('Выберите чат');
        return;
    }
    
    const input = document.getElementById('messageInput');
    const content = input.value.trim();
    
    if (!content) {
        return;
    }
    
    input.value = '';
    input.style.height = 'auto';
    
    const result = await apiRequest(`/messages/${currentChat.participantId}`, 'POST', {
        content
    });
    
    if (result) {
        // Message will be added via WebSocket
    }
}

/**
 * Auto-resize textarea
 */
function setupMessageInput() {
    const textarea = document.getElementById('messageInput');
    
    textarea.addEventListener('input', (e) => {
        e.target.style.height = 'auto';
        e.target.style.height = Math.min(e.target.scrollHeight, 100) + 'px';
    });
    
    textarea.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });
}

// ========================================
// CONTACTS FUNCTIONS
// ========================================

/**
 * Load contacts
 */
async function loadContacts() {
    const result = await apiRequest('/contacts');
    
    if (result && result.contacts) {
        contactsCache = result.contacts;
        renderContactsList(result.contacts);
    }
}

/**
 * Render contacts list
 */
function renderContactsList(contacts) {
    const contactsList = document.getElementById('contactsList');
    const emptyContacts = document.getElementById('emptyContacts');
    
    contactsList.innerHTML = '';
    
    if (contacts.length === 0) {
        emptyContacts.style.display = 'flex';
        return;
    }
    
    emptyContacts.style.display = 'none';
    
    contacts.forEach(contact => {
        const contactItem = document.createElement('div');
        contactItem.className = 'contact-item';
        
        const isOnline = usersOnline.has(contact.id);
        const statusText = isOnline ? 'Online' : 'Offline';
        const statusClass = isOnline ? 'online' : 'offline';
        
        contactItem.innerHTML = `
            <div class="contact-avatar">
                <span>${getInitials(contact.fullName)}</span>
            </div>
            <div class="chat-item-info">
                <div class="contact-item-name">${contact.fullName}</div>
                <div class="contact-item-status">
                    <span class="status-indicator ${statusClass}"></span>
                    ${statusText}
                </div>
            </div>
        `;
        
        contactItem.addEventListener('click', () => {
            openChatWithContact(contact);
        });
        
        contactsList.appendChild(contactItem);
    });
}

/**
 * Open chat with contact
 */
async function openChatWithContact(contact) {
    const result = await apiRequest('/chats', 'POST', {
        participantId: contact.id
    });
    
    if (result && result.chat) {
        loadChats();
        // Select the chat
        const chatItems = document.querySelectorAll('.chat-item');
        for (let item of chatItems) {
            if (item.textContent.includes(contact.fullName)) {
                item.click();
                break;
            }
        }
    }
}

/**
 * Add contact
 */
async function addContact(userId) {
    const result = await apiRequest('/contacts', 'POST', {
        userId
    });
    
    if (result) {
        showSuccess('Контакт добавлен');
        loadContacts();
        closeModal('addContactModal');
    }
}

/**
 * Search users
 */
async function searchUsers(query) {
    if (!query.trim()) {
        document.getElementById('searchResults').innerHTML = '';
        return;
    }
    
    const result = await apiRequest(`/users/search?q=${encodeURIComponent(query)}`);
    
    if (result && result.users) {
        renderSearchResults(result.users);
    }
}

/**
 * Render search results
 */
function renderSearchResults(users) {
    const resultsContainer = document.getElementById('searchResults');
    resultsContainer.innerHTML = '';
    
    users.forEach(user => {
        if (user.id === currentUser.id) return;
        
        const isContact = contactsCache.some(c => c.id === user.id);
        
        const resultItem = document.createElement('div');
        resultItem.className = 'search-result-item';
        
        resultItem.innerHTML = `
            <div class="result-user-info">
                <div class="result-avatar">
                    <span>${getInitials(user.fullName)}</span>
                </div>
                <div class="result-details">
                    <div class="result-username">${user.fullName}</div>
                    <div class="result-email">@${user.username}</div>
                </div>
            </div>
            <div class="result-action">
                ${isContact ? 
                    `<button class="btn btn-small" disabled>Добавлен</button>` :
                    `<button class="btn btn-primary btn-small" onclick="addContact(${user.id})">
                        <i class="fas fa-plus"></i>
                    </button>`
                }
            </div>
        `;
        
        resultsContainer.appendChild(resultItem);
    });
}

// ========================================
// GROUPS FUNCTIONS
// ========================================

/**
 * Load groups
 */
async function loadGroups() {
    const result = await apiRequest('/groups');
    
    if (result && result.groups) {
        groupsCache = result.groups;
        renderGroupsList(result.groups);
    }
}

/**
 * Render groups list
 */
function renderGroupsList(groups) {
    const groupsList = document.getElementById('groupsList');
    const emptyGroups = document.getElementById('emptyGroups');
    
    groupsList.innerHTML = '';
    
    if (groups.length === 0) {
        emptyGroups.style.display = 'flex';
        return;
    }
    
    emptyGroups.style.display = 'none';
    
    groups.forEach(group => {
        const groupItem = document.createElement('div');
        groupItem.className = 'group-item';
        
        const lastMessage = group.lastMessage ? group.lastMessage.substring(0, 50) : 'Нет сообщений';
        
        groupItem.innerHTML = `
            <div class="group-avatar">
                <i class="fas fa-users"></i>
            </div>
            <div class="chat-item-info">
                <div class="group-item-name">${group.name}</div>
                <div class="group-item-preview">${lastMessage}</div>
            </div>
            <div class="group-item-time">${formatTime(group.lastMessageTime)}</div>
        `;
        
        groupItem.addEventListener('click', () => {
            selectGroup(group);
        });
        
        groupsList.appendChild(groupItem);
    });
}

/**
 * Create group
 */
async function createGroup(event) {
    event.preventDefault();
    
    const groupName = document.getElementById('groupNameInput').value;
    const memberCheckboxes = document.querySelectorAll('.checkbox-item input[type="checkbox"]:checked');
    
    if (!groupName.trim()) {
        showError('Введите название группы');
        return;
    }
    
    if (memberCheckboxes.length === 0) {
        showError('Выберите участников');
        return;
    }
    
    const memberIds = Array.from(memberCheckboxes).map(cb => parseInt(cb.getAttribute('data-user-id')));
    
    setLoading(true);
    
    const result = await apiRequest('/groups', 'POST', {
        name: groupName,
        memberIds
    });
    
    setLoading(false);
    
    if (result) {
        showSuccess('Группа создана');
        loadGroups();
        closeModal('createGroupModal');
        document.getElementById('groupNameInput').value = '';
    }
}

/**
 * Select group
 */
async function selectGroup(group) {
    currentChat = { ...group, isGroup: true };
    
    // Update UI similar to chat selection
    document.getElementById('chatTitle').textContent = group.name;
    document.getElementById('chatStatus').textContent = `${group.memberCount} участников`;
    
    // Load group messages
    await loadGroupMessages(group.id);
}

/**
 * Load group messages
 */
async function loadGroupMessages(groupId) {
    const result = await apiRequest(`/groups/${groupId}/messages`);
    
    if (result && result.messages) {
        renderMessages(result.messages);
    }
}

// ========================================
// PROFILE & SETTINGS
// ========================================

/**
 * Open profile modal
 */
function openProfileModal() {
    const user = currentUser;
    document.getElementById('profileUsername').textContent = user.username;
    document.getElementById('profileFullName').textContent = user.fullName;
    document.getElementById('profileEmail').textContent = user.email;
    document.getElementById('profileStatusInput').value = user.status || '';
    document.getElementById('onlineStatusSelect').value = user.onlineStatus || 'online';
    
    openModal('profileModal');
}

/**
 * Update profile
 */
async function updateProfile() {
    const status = document.getElementById('profileStatusInput').value;
    const onlineStatus = document.getElementById('onlineStatusSelect').value;
    
    const result = await apiRequest('/users/profile', 'PUT', {
        status,
        onlineStatus
    });
    
    if (result) {
        currentUser = result.user;
        showSuccess('Профиль обновлен');
        closeModal('profileModal');
    }
}

/**
 * Update settings
 */
async function updateSettings() {
    const settings = {
        notificationsEnabled: document.getElementById('notificationsEnabled').checked,
        soundEnabled: document.getElementById('soundEnabled').checked,
        showOnlineStatus: document.getElementById('showOnlineStatus').checked,
        allowMessageRequests: document.getElementById('allowMessageRequests').checked,
        theme: document.getElementById('themeSelect').value,
        fontSize: document.getElementById('fontSizeSelect').value
    };
    
    localStorage.setItem('settings', JSON.stringify(settings));
    toggleTheme(settings.theme);
    
    showSuccess('Настройки сохранены');
    closeModal('settingsModal');
}

/**
 * Delete account
 */
async function deleteAccount() {
    const confirmed = await showConfirmation(
        'Удалить аккаунт',
        'Это действие нельзя отменить. Все ваши данные будут удалены.'
    );
    
    if (confirmed) {
        setLoading(true);
        const result = await apiRequest('/users/account', 'DELETE');
        setLoading(false);
        
        if (result) {
            showSuccess('Аккаунт удален');
            logout();
        }
    }
}

/**
 * Show confirmation dialog
 */
function showConfirmation(title, message) {
    return new Promise((resolve) => {
        document.getElementById('confirmTitle').textContent = title;
        document.getElementById('confirmMessage').textContent = message;
        
        const modal = document.getElementById('confirmModal');
        modal.classList.add('active');
        
        const cancelBtn = document.getElementById('confirmCancel');
        const actionBtn = document.getElementById('confirmAction');
        
        const cleanup = () => {
            cancelBtn.removeEventListener('click', onCancel);
            actionBtn.removeEventListener('click', onAction);
        };
        
        const onCancel = () => {
            cleanup();
            modal.classList.remove('active');
            resolve(false);
        };
        
        const onAction = () => {
            cleanup();
            modal.classList.remove('active');
            resolve(true);
        };
        
        cancelBtn.addEventListener('click', onCancel);
        actionBtn.addEventListener('click', onAction);
    });
}

// ========================================
// WEBSOCKET FUNCTIONS
// ========================================

/**
 * Initialize WebSocket connection
 */
function initializeSocket() {
    // For this implementation, we'll use fetch polling instead of WebSocket
    // In production, you'd use Socket.io or native WebSocket
    startMessagePolling();
    startOnlineStatusPolling();
}

/**
 * Poll for new messages
 */
function startMessagePolling() {
    setInterval(async () => {
        if (currentChat) {
            const participantId = currentChat.participantId;
            const result = await apiRequest(`/messages/${participantId}`);
            
            if (result && result.messages) {
                if (messagesCache[participantId]?.length !== result.messages.length) {
                    messagesCache[participantId] = result.messages;
                    renderMessages(result.messages);
                }
            }
        }
    }, 2000);
}

/**
 * Poll for online status
 */
function startOnlineStatusPolling() {
    setInterval(async () => {
        const result = await apiRequest('/users/online-status');
        
        if (result && result.onlineUsers) {
            usersOnline = new Set(result.onlineUsers);
            
            // Update chat list
            loadChats();
            
            // Update contact list
            if (currentChat) {
                const statusIndicator = document.querySelector('.status-dot');
                const statusText = document.getElementById('chatStatus');
                if (usersOnline.has(currentChat.participantId)) {
                    statusIndicator.className = 'status-dot online';
                    statusText.textContent = 'Online';
                } else {
                    statusIndicator.className = 'status-dot offline';
                    statusText.textContent = 'Offline';
                }
            }
        }
    }, 3000);
}

// ========================================
// EMOJI PICKER
// ========================================

/**
 * Render emoji picker
 */
function renderEmojiPicker() {
    const grid = document.getElementById('emojiGrid');
    grid.innerHTML = '';
    
    EMOJIS.forEach(emoji => {
        const item = document.createElement('div');
        item.className = 'emoji-item';
        item.textContent = emoji;
        item.addEventListener('click', () => {
            const textarea = document.getElementById('messageInput');
            textarea.value += emoji;
            textarea.focus();
            closeModal('emojiPickerModal');
        });
        grid.appendChild(item);
    });
}

// ========================================
// SIDEBAR SEARCH
// ========================================

/**
 * Setup sidebar search
 */
function setupSidebarSearch() {
    const searchInput = document.getElementById('searchInput');
    
    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase();
        
        // Filter chats
        document.querySelectorAll('.chat-item').forEach(item => {
            const name = item.textContent.toLowerCase();
            item.style.display = name.includes(query) ? '' : 'none';
        });
        
        // Filter contacts
        document.querySelectorAll('.contact-item').forEach(item => {
            const name = item.textContent.toLowerCase();
            item.style.display = name.includes(query) ? '' : 'none';
        });
        
        // Filter groups
        document.querySelectorAll('.group-item').forEach(item => {
            const name = item.textContent.toLowerCase();
            item.style.display = name.includes(query) ? '' : 'none';
        });
    });
}

// ========================================
// LOAD SETTINGS
// ========================================

/**
 * Load user settings
 */
function loadSettings() {
    const settings = JSON.parse(localStorage.getItem('settings') || '{}');
    
    if (settings.notificationsEnabled !== undefined) {
        document.getElementById('notificationsEnabled').checked = settings.notificationsEnabled;
    }
    if (settings.soundEnabled !== undefined) {
        document.getElementById('soundEnabled').checked = settings.soundEnabled;
    }
    if (settings.showOnlineStatus !== undefined) {
        document.getElementById('showOnlineStatus').checked = settings.showOnlineStatus;
    }
    if (settings.allowMessageRequests !== undefined) {
        document.getElementById('allowMessageRequests').checked = settings.allowMessageRequests;
    }
    if (settings.theme) {
        document.getElementById('themeSelect').value = settings.theme;
        toggleTheme(settings.theme);
    }
    if (settings.fontSize) {
        document.getElementById('fontSizeSelect').value = settings.fontSize;
    }
}

// ========================================
// EVENT LISTENERS SETUP
// ========================================

/**
 * Setup all event listeners
 */
function setupEventListeners() {
    // Auth
    document.getElementById('loginForm').addEventListener('submit', login);
    document.getElementById('registerForm').addEventListener('submit', register);
    document.getElementById('switchToRegister').addEventListener('click', () => switchAuthScreen('register'));
    document.getElementById('switchToLogin').addEventListener('click', () => switchAuthScreen('login'));
    
    // Password strength
    document.getElementById('registerPassword').addEventListener('input', updatePasswordStrength);
    document.getElementById('registerConfirmPassword').addEventListener('input', updatePasswordStrength);
    
    // Chat
    document.getElementById('sendBtn').addEventListener('click', sendMessage);
    setupMessageInput();
    
    // Profile & Settings
    document.getElementById('profileBtn').addEventListener('click', openProfileModal);
    document.getElementById('settingsBtn').addEventListener('click', () => openModal('settingsModal'));
    document.getElementById('logoutBtn').addEventListener('click', logout);
    document.getElementById('saveProfileBtn').addEventListener('click', updateProfile);
    document.getElementById('saveSettingsBtn').addEventListener('click', updateSettings);
    document.getElementById('deleteAccountBtn').addEventListener('click', deleteAccount);
    document.getElementById('updateStatusBtn').addEventListener('click', updateProfile);
    
    // Contacts
    document.getElementById('addContactBtn').addEventListener('click', () => openModal('addContactModal'));
    document.getElementById('searchUserInput').addEventListener('input', (e) => {
        searchUsers(e.target.value);
    });
    
    // Groups
    document.getElementById('createGroupBtn').addEventListener('click', openModal('createGroupModal'));
    
    // Emoji
    document.getElementById('emojiBtn').addEventListener('click', () => {
        renderEmojiPicker();
        openModal('emojiPickerModal');
    });
    
    // Details sidebar
    document.getElementById('chatInfoBtn').addEventListener('click', () => {
        document.getElementById('detailsSidebar').classList.toggle('active');
    });
    document.getElementById('closeDetailsBtn').addEventListener('click', () => {
        document.getElementById('detailsSidebar').classList.remove('active');
    });
    
    // Modals
    setupModals();
    
    // Tabs
    setupTabSwitching();
    
    // Search
    setupSidebarSearch();
}

// ========================================
// INITIALIZATION
// ========================================

/**
 * Initialize application
 */
function initApp() {
    // Load settings
    loadSettings();
    
    // Check if user is logged in
    const token = localStorage.getItem('authToken');
    const user = localStorage.getItem('user');
    
    if (token && user) {
        currentUser = JSON.parse(user);
        showChatApp();
        initializeSocket();
        loadChats();
        loadContacts();
        loadGroups();
    }
    
    // Setup event listeners
    setupEventListeners();
    
    // Render emoji picker
    renderEmojiPicker();
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', initApp);

// Handle page visibility for online status
document.addEventListener('visibilitychange', async () => {
    if (document.hidden) {
        await apiRequest('/users/status', 'PUT', {
            onlineStatus: 'away'
        });
    } else {
        await apiRequest('/users/status', 'PUT', {
            onlineStatus: 'online'
        });
    }
});

// Update online status before leaving
window.addEventListener('beforeunload', async () => {
    if (currentUser) {
        await apiRequest('/users/status', 'PUT', {
            onlineStatus: 'offline'
        });
    }
});
