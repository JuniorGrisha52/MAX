// ========================================
// MAX MESSENGER - BACKEND SERVER
// Node.js + Express + SQLite
// ========================================

const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');

// ========================================
// CONFIGURATION
// ========================================

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const DB_PATH = path.join(__dirname, 'maxmessenger.db');

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ========================================
// DATABASE INITIALIZATION
// ========================================

const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        console.error('Database error:', err);
    } else {
        console.log('Connected to SQLite database');
        initDatabase();
    }
});

/**
 * Initialize database schema
 */
function initDatabase() {
    db.serialize(() => {
        // Users table
        db.run(`
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                fullName TEXT NOT NULL,
                passwordHash TEXT NOT NULL,
                avatar TEXT,
                status TEXT DEFAULT '',
                onlineStatus TEXT DEFAULT 'offline',
                createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        // Messages table
        db.run(`
            CREATE TABLE IF NOT EXISTS messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                senderId INTEGER NOT NULL,
                recipientId INTEGER,
                groupId INTEGER,
                content TEXT NOT NULL,
                isRead BOOLEAN DEFAULT 0,
                createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (senderId) REFERENCES users(id),
                FOREIGN KEY (recipientId) REFERENCES users(id),
                FOREIGN KEY (groupId) REFERENCES groups(id)
            )
        `);
        
        // Contacts table
        db.run(`
            CREATE TABLE IF NOT EXISTS contacts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                userId INTEGER NOT NULL,
                contactUserId INTEGER NOT NULL,
                addedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (userId) REFERENCES users(id),
                FOREIGN KEY (contactUserId) REFERENCES users(id),
                UNIQUE(userId, contactUserId)
            )
        `);
        
        // Groups table
        db.run(`
            CREATE TABLE IF NOT EXISTS groups (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                description TEXT,
                creatorId INTEGER NOT NULL,
                avatar TEXT,
                createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (creatorId) REFERENCES users(id)
            )
        `);
        
        // Group members table
        db.run(`
            CREATE TABLE IF NOT EXISTS group_members (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                groupId INTEGER NOT NULL,
                userId INTEGER NOT NULL,
                role TEXT DEFAULT 'member',
                joinedAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (groupId) REFERENCES groups(id),
                FOREIGN KEY (userId) REFERENCES users(id),
                UNIQUE(groupId, userId)
            )
        `);
        
        // Typing indicators table
        db.run(`
            CREATE TABLE IF NOT EXISTS typing_indicators (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                userId INTEGER NOT NULL,
                chatId INTEGER,
                groupId INTEGER,
                isTyping BOOLEAN DEFAULT 1,
                timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (userId) REFERENCES users(id)
            )
        `);
        
        // Attachments table
        db.run(`
            CREATE TABLE IF NOT EXISTS attachments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                messageId INTEGER NOT NULL,
                fileName TEXT NOT NULL,
                fileUrl TEXT NOT NULL,
                fileSize INTEGER,
                createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (messageId) REFERENCES messages(id)
            )
        `);
        
        console.log('Database schema initialized');
    });
}

// ========================================
// DATABASE HELPER FUNCTIONS
// ========================================

/**
 * Run query that returns all rows
 */
function dbAll(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
}

/**
 * Run query that returns one row
 */
function dbGet(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
}

/**
 * Run query for insert/update/delete
 */
function dbRun(sql, params = []) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function(err) {
            if (err) reject(err);
            else resolve({ id: this.lastID, changes: this.changes });
        });
    });
}

// ========================================
// AUTHENTICATION MIDDLEWARE
// ========================================

/**
 * Verify JWT token
 */
function verifyToken(req, res, next) {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
        return res.status(401).json({ error: 'No token provided' });
    }
    
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.userId = decoded.userId;
        next();
    } catch (error) {
        res.status(401).json({ error: 'Invalid token' });
    }
}

// ========================================
// AUTH ROUTES
// ========================================

/**
 * Register new user
 */
app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, email, fullName, password } = req.body;
        
        // Validation
        if (!username || !email || !fullName || !password) {
            return res.status(400).json({ error: 'Missing required fields' });
        }
        
        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters' });
        }
        
        // Check if user exists
        const existing = await dbGet('SELECT id FROM users WHERE username = ? OR email = ?', [username, email]);
        if (existing) {
            return res.status(409).json({ error: 'Username or email already exists' });
        }
        
        // Hash password
        const passwordHash = await bcrypt.hash(password, 10);
        
        // Create user
        const result = await dbRun(
            `INSERT INTO users (username, email, fullName, passwordHash) VALUES (?, ?, ?, ?)`,
            [username, email, fullName, passwordHash]
        );
        
        res.status(201).json({
            message: 'User registered successfully',
            userId: result.id
        });
        
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Login user
 */
app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        // Validation
        if (!username || !password) {
            return res.status(400).json({ error: 'Missing username or password' });
        }
        
        // Find user
        const user = await dbGet('SELECT * FROM users WHERE username = ?', [username]);
        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        // Check password
        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        
        // Generate token
        const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' });
        
        // Update online status
        await dbRun('UPDATE users SET onlineStatus = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?', ['online', user.id]);
        
        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                fullName: user.fullName,
                avatar: user.avatar,
                status: user.status,
                onlineStatus: 'online'
            }
        });
        
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ========================================
// USER ROUTES
// ========================================

/**
 * Get user profile
 */
app.get('/api/users/profile', verifyToken, async (req, res) => {
    try {
        const user = await dbGet('SELECT * FROM users WHERE id = ?', [req.userId]);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        res.json({
            id: user.id,
            username: user.username,
            email: user.email,
            fullName: user.fullName,
            avatar: user.avatar,
            status: user.status,
            onlineStatus: user.onlineStatus
        });
        
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Update user profile
 */
app.put('/api/users/profile', verifyToken, async (req, res) => {
    try {
        const { status, onlineStatus, avatar, fullName } = req.body;
        
        const updates = [];
        const params = [];
        
        if (status !== undefined) {
            updates.push('status = ?');
            params.push(status);
        }
        
        if (onlineStatus !== undefined) {
            updates.push('onlineStatus = ?');
            params.push(onlineStatus);
        }
        
        if (avatar !== undefined) {
            updates.push('avatar = ?');
            params.push(avatar);
        }
        
        if (fullName !== undefined) {
            updates.push('fullName = ?');
            params.push(fullName);
        }
        
        if (updates.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }
        
        updates.push('updatedAt = CURRENT_TIMESTAMP');
        params.push(req.userId);
        
        await dbRun(
            `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
            params
        );
        
        const user = await dbGet('SELECT * FROM users WHERE id = ?', [req.userId]);
        
        res.json({
            message: 'Profile updated',
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                fullName: user.fullName,
                avatar: user.avatar,
                status: user.status,
                onlineStatus: user.onlineStatus
            }
        });
        
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Update user status
 */
app.put('/api/users/status', verifyToken, async (req, res) => {
    try {
        const { onlineStatus } = req.body;
        
        await dbRun('UPDATE users SET onlineStatus = ?, updatedAt = CURRENT_TIMESTAMP WHERE id = ?', [onlineStatus, req.userId]);
        
        res.json({ message: 'Status updated' });
        
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Get online users
 */
app.get('/api/users/online-status', verifyToken, async (req, res) => {
    try {
        const users = await dbAll('SELECT id FROM users WHERE onlineStatus = ?', ['online']);
        const onlineUserIds = users.map(u => u.id);
        
        res.json({ onlineUsers: onlineUserIds });
        
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Search users
 */
app.get('/api/users/search', verifyToken, async (req, res) => {
    try {
        const q = req.query.q || '';
        
        if (q.length < 2) {
            return res.json({ users: [] });
        }
        
        const users = await dbAll(
            `SELECT id, username, email, fullName, avatar, onlineStatus FROM users 
             WHERE (username LIKE ? OR fullName LIKE ? OR email LIKE ?) AND id != ?
             LIMIT 20`,
            [`%${q}%`, `%${q}%`, `%${q}%`, req.userId]
        );
        
        res.json({ users });
        
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Delete account
 */
app.delete('/api/users/account', verifyToken, async (req, res) => {
    try {
        // Delete all user data
        await dbRun('DELETE FROM messages WHERE senderId = ? OR recipientId = ?', [req.userId, req.userId]);
        await dbRun('DELETE FROM contacts WHERE userId = ? OR contactUserId = ?', [req.userId, req.userId]);
        await dbRun('DELETE FROM group_members WHERE userId = ?', [req.userId]);
        await dbRun('DELETE FROM groups WHERE creatorId = ?', [req.userId]);
        await dbRun('DELETE FROM users WHERE id = ?', [req.userId]);
        
        res.json({ message: 'Account deleted' });
        
    } catch (error) {
        console.error('Delete account error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ========================================
// MESSAGE ROUTES
// ========================================

/**
 * Get messages with user
 */
app.get('/api/messages/:participantId', verifyToken, async (req, res) => {
    try {
        const participantId = parseInt(req.params.participantId);
        
        const messages = await dbAll(
            `SELECT m.*, 
                    u_sender.username as senderName, u_sender.avatar as senderAvatar,
                    u_recipient.username as recipientName
             FROM messages m
             LEFT JOIN users u_sender ON m.senderId = u_sender.id
             LEFT JOIN users u_recipient ON m.recipientId = u_recipient.id
             WHERE (m.senderId = ? AND m.recipientId = ?) OR (m.senderId = ? AND m.recipientId = ?)
             ORDER BY m.createdAt ASC`,
            [req.userId, participantId, participantId, req.userId]
        );
        
        res.json({ messages });
        
    } catch (error) {
        console.error('Get messages error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Send message
 */
app.post('/api/messages/:participantId', verifyToken, async (req, res) => {
    try {
        const participantId = parseInt(req.params.participantId);
        const { content } = req.body;
        
        if (!content) {
            return res.status(400).json({ error: 'Message content is required' });
        }
        
        // Verify recipient exists
        const recipient = await dbGet('SELECT id FROM users WHERE id = ?', [participantId]);
        if (!recipient) {
            return res.status(404).json({ error: 'Recipient not found' });
        }
        
        // Create message
        const result = await dbRun(
            `INSERT INTO messages (senderId, recipientId, content) VALUES (?, ?, ?)`,
            [req.userId, participantId, content]
        );
        
        const message = await dbGet(
            `SELECT m.*, u.username as senderName, u.avatar as senderAvatar 
             FROM messages m
             LEFT JOIN users u ON m.senderId = u.id
             WHERE m.id = ?`,
            [result.id]
        );
        
        res.status(201).json({ message });
        
    } catch (error) {
        console.error('Send message error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Mark messages as read
 */
app.post('/api/messages/:participantId/read', verifyToken, async (req, res) => {
    try {
        const participantId = parseInt(req.params.participantId);
        
        await dbRun(
            'UPDATE messages SET isRead = 1 WHERE recipientId = ? AND senderId = ?',
            [req.userId, participantId]
        );
        
        res.json({ message: 'Messages marked as read' });
        
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Get chat list
 */
app.get('/api/chats', verifyToken, async (req, res) => {
    try {
        const chats = await dbAll(
            `SELECT DISTINCT 
                CASE WHEN m.senderId = ? THEN m.recipientId ELSE m.senderId END as participantId,
                u.fullName as participantName,
                u.avatar as participantAvatar,
                u.onlineStatus,
                (SELECT content FROM messages 
                 WHERE (senderId = ? AND recipientId = u.id) OR (senderId = u.id AND recipientId = ?)
                 ORDER BY createdAt DESC LIMIT 1) as lastMessage,
                (SELECT createdAt FROM messages 
                 WHERE (senderId = ? AND recipientId = u.id) OR (senderId = u.id AND recipientId = ?)
                 ORDER BY createdAt DESC LIMIT 1) as lastMessageTime,
                (SELECT COUNT(*) FROM messages 
                 WHERE recipientId = ? AND senderId = u.id AND isRead = 0) as unreadCount,
                u.id
             FROM messages m
             JOIN users u ON (m.senderId = ? AND u.id = m.recipientId) OR (m.recipientId = ? AND u.id = m.senderId)
             WHERE m.senderId = ? OR m.recipientId = ?
             GROUP BY participantId
             ORDER BY lastMessageTime DESC`,
            [req.userId, req.userId, req.userId, req.userId, req.userId, req.userId, req.userId, req.userId, req.userId, req.userId]
        );
        
        res.json({ chats: chats || [] });
        
    } catch (error) {
        console.error('Get chats error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Create or get chat with user
 */
app.post('/api/chats', verifyToken, async (req, res) => {
    try {
        const { participantId } = req.body;
        
        // Verify user exists
        const user = await dbGet('SELECT * FROM users WHERE id = ?', [participantId]);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        // Check if chat exists
        const existing = await dbGet(
            `SELECT m.* FROM messages m 
             WHERE (m.senderId = ? AND m.recipientId = ?) OR (m.senderId = ? AND m.recipientId = ?)
             ORDER BY m.createdAt DESC LIMIT 1`,
            [req.userId, participantId, participantId, req.userId]
        );
        
        res.json({
            chat: {
                id: existing ? existing.id : null,
                participantId: participantId,
                participantName: user.fullName,
                participantAvatar: user.avatar,
                onlineStatus: user.onlineStatus
            }
        });
        
    } catch (error) {
        console.error('Create chat error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ========================================
// CONTACTS ROUTES
// ========================================

/**
 * Get user contacts
 */
app.get('/api/contacts', verifyToken, async (req, res) => {
    try {
        const contacts = await dbAll(
            `SELECT u.id, u.username, u.email, u.fullName, u.avatar, u.onlineStatus
             FROM contacts c
             JOIN users u ON c.contactUserId = u.id
             WHERE c.userId = ?
             ORDER BY u.fullName ASC`,
            [req.userId]
        );
        
        res.json({ contacts });
        
    } catch (error) {
        console.error('Get contacts error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Add contact
 */
app.post('/api/contacts', verifyToken, async (req, res) => {
    try {
        const { userId } = req.body;
        
        // Verify user exists
        const user = await dbGet('SELECT id FROM users WHERE id = ?', [userId]);
        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }
        
        // Check if already contact
        const existing = await dbGet('SELECT id FROM contacts WHERE userId = ? AND contactUserId = ?', [req.userId, userId]);
        if (existing) {
            return res.status(409).json({ error: 'Already a contact' });
        }
        
        // Add contact
        await dbRun(
            'INSERT INTO contacts (userId, contactUserId) VALUES (?, ?)',
            [req.userId, userId]
        );
        
        res.status(201).json({ message: 'Contact added' });
        
    } catch (error) {
        console.error('Add contact error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Remove contact
 */
app.delete('/api/contacts/:contactId', verifyToken, async (req, res) => {
    try {
        const contactId = parseInt(req.params.contactId);
        
        await dbRun(
            'DELETE FROM contacts WHERE userId = ? AND contactUserId = ?',
            [req.userId, contactId]
        );
        
        res.json({ message: 'Contact removed' });
        
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ========================================
// GROUP ROUTES
// ========================================

/**
 * Get user groups
 */
app.get('/api/groups', verifyToken, async (req, res) => {
    try {
        const groups = await dbAll(
            `SELECT g.id, g.name, g.description, g.avatar, g.createdAt, g.updatedAt,
                    COUNT(DISTINCT gm.userId) as memberCount,
                    (SELECT content FROM messages WHERE groupId = g.id ORDER BY createdAt DESC LIMIT 1) as lastMessage,
                    (SELECT createdAt FROM messages WHERE groupId = g.id ORDER BY createdAt DESC LIMIT 1) as lastMessageTime
             FROM groups g
             JOIN group_members gm ON g.id = gm.groupId
             WHERE gm.userId = ?
             GROUP BY g.id
             ORDER BY g.updatedAt DESC`,
            [req.userId]
        );
        
        res.json({ groups });
        
    } catch (error) {
        console.error('Get groups error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Create group
 */
app.post('/api/groups', verifyToken, async (req, res) => {
    try {
        const { name, memberIds, description } = req.body;
        
        if (!name || !memberIds || memberIds.length === 0) {
            return res.status(400).json({ error: 'Name and members are required' });
        }
        
        // Create group
        const result = await dbRun(
            'INSERT INTO groups (name, description, creatorId) VALUES (?, ?, ?)',
            [name, description || '', req.userId]
        );
        
        const groupId = result.id;
        
        // Add creator as admin
        await dbRun(
            'INSERT INTO group_members (groupId, userId, role) VALUES (?, ?, ?)',
            [groupId, req.userId, 'admin']
        );
        
        // Add members
        for (const memberId of memberIds) {
            await dbRun(
                'INSERT INTO group_members (groupId, userId) VALUES (?, ?)',
                [groupId, memberId]
            );
        }
        
        const group = await dbGet('SELECT * FROM groups WHERE id = ?', [groupId]);
        
        res.status(201).json({ group });
        
    } catch (error) {
        console.error('Create group error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Get group messages
 */
app.get('/api/groups/:groupId/messages', verifyToken, async (req, res) => {
    try {
        const groupId = parseInt(req.params.groupId);
        
        // Verify user is member
        const membership = await dbGet(
            'SELECT id FROM group_members WHERE groupId = ? AND userId = ?',
            [groupId, req.userId]
        );
        
        if (!membership) {
            return res.status(403).json({ error: 'Not a member of this group' });
        }
        
        const messages = await dbAll(
            `SELECT m.*, u.username as senderName, u.avatar as senderAvatar
             FROM messages m
             JOIN users u ON m.senderId = u.id
             WHERE m.groupId = ?
             ORDER BY m.createdAt ASC`,
            [groupId]
        );
        
        res.json({ messages });
        
    } catch (error) {
        console.error('Get group messages error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Send group message
 */
app.post('/api/groups/:groupId/messages', verifyToken, async (req, res) => {
    try {
        const groupId = parseInt(req.params.groupId);
        const { content } = req.body;
        
        if (!content) {
            return res.status(400).json({ error: 'Message content is required' });
        }
        
        // Verify user is member
        const membership = await dbGet(
            'SELECT id FROM group_members WHERE groupId = ? AND userId = ?',
            [groupId, req.userId]
        );
        
        if (!membership) {
            return res.status(403).json({ error: 'Not a member of this group' });
        }
        
        // Create message
        const result = await dbRun(
            'INSERT INTO messages (senderId, groupId, content) VALUES (?, ?, ?)',
            [req.userId, groupId, content]
        );
        
        // Update group timestamp
        await dbRun('UPDATE groups SET updatedAt = CURRENT_TIMESTAMP WHERE id = ?', [groupId]);
        
        const message = await dbGet(
            `SELECT m.*, u.username as senderName FROM messages m
             JOIN users u ON m.senderId = u.id
             WHERE m.id = ?`,
            [result.id]
        );
        
        res.status(201).json({ message });
        
    } catch (error) {
        console.error('Send group message error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Get group members
 */
app.get('/api/groups/:groupId/members', verifyToken, async (req, res) => {
    try {
        const groupId = parseInt(req.params.groupId);
        
        const members = await dbAll(
            `SELECT u.id, u.username, u.fullName, u.avatar, u.onlineStatus, gm.role
             FROM group_members gm
             JOIN users u ON gm.userId = u.id
             WHERE gm.groupId = ?
             ORDER BY gm.role DESC, u.fullName ASC`,
            [groupId]
        );
        
        res.json({ members });
        
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

/**
 * Leave group
 */
app.post('/api/groups/:groupId/leave', verifyToken, async (req, res) => {
    try {
        const groupId = parseInt(req.params.groupId);
        
        await dbRun(
            'DELETE FROM group_members WHERE groupId = ? AND userId = ?',
            [groupId, req.userId]
        );
        
        res.json({ message: 'Left group' });
        
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ========================================
// ERROR HANDLING
// ========================================

/**
 * 404 handler
 */
app.use((req, res) => {
    res.status(404).json({ error: 'Route not found' });
});

/**
 * Error handler
 */
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({ error: 'Internal server error' });
});

// ========================================
// START SERVER
// ========================================

app.listen(PORT, () => {
    console.log(`
    ╔════════════════════════════════════════════╗
    ║    MAX MESSENGER SERVER STARTED            ║
    ╠════════════════════════════════════════════╣
    ║  Server: http://localhost:${PORT}           
    ║  Database: ${DB_PATH}
    ║  API: http://localhost:${PORT}/api
    ╚════════════════════════════════════════════╝
    `);
});

// Handle graceful shutdown
process.on('SIGINT', () => {
    console.log('\nShutting down server...');
    db.close((err) => {
        if (err) {
            console.error('Error closing database:', err);
        } else {
            console.log('Database connection closed');
        }
        process.exit(0);
    });
});
