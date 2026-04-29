const { createServer } = require('http');
const next = require('next');
const { Server } = require('socket.io');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const dev = process.env.NODE_ENV !== 'production';
const app = next({ dev });
const handle = app.getRequestHandler();
require('dotenv').config({ path: '.env.local' });

// JSON file storage
const DATA_FILE = path.join(__dirname, 'data.json');

// Initialize data file if it doesn't exist
if (!fs.existsSync(DATA_FILE)) {
  const initialData = {
    users: [],
    conversations: [],
    messages: []
  };
  fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
}

function readData() {
  const data = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(data);
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

app.prepare().then(() => {
  const server = createServer((req, res) => handle(req, res));
  const io = new Server(server, { cors: { origin: '*' } });

  const users = new Map();
  const userRooms = new Map();

  // Auto-create admin on startup if not exists
  const data = readData();
  const adminExists = data.users.find(u => u.role === 'admin');
  if (!adminExists) {
    const hashedPassword = bcrypt.hashSync('admin123', 10);
    const adminUser = {
      _id: 'admin_' + Date.now(),
      name: 'Admin',
      email: 'admin@example.com',
      password: hashedPassword,
      role: 'admin',
      onlineStatus: false,
      createdAt: new Date()
    };
    data.users.push(adminUser);
    writeData(data);
    console.log('✅ Admin created: admin@example.com / admin123');
  }

  io.on('connection', (socket) => {
    console.log('Client connected:', socket.id);

    socket.on('user-connected', (userId) => {
      users.set(userId, socket.id);
      socket.userId = userId;
      
      // Update online status
      const data = readData();
      const user = data.users.find(u => u._id === userId);
      if (user) {
        user.onlineStatus = true;
        user.lastSeen = new Date();
        writeData(data);
      }
      socket.broadcast.emit('user-online', { userId });
    });

    socket.on('join-conversation', (conversationId) => {
      if (userRooms.get(socket.id)) {
        socket.leave(userRooms.get(socket.id));
      }
      socket.join(conversationId);
      userRooms.set(socket.id, conversationId);
    });

    socket.on('send-message', (data) => {
      const { conversationId, content, senderId, recipientId, type } = data;
      
      // Save to JSON file
      const fileData = readData();
      const newMessage = {
        _id: Date.now().toString(),
        conversationId,
        senderId,
        recipientId,
        content,
        type: type || 'text',
        createdAt: new Date(),
        read: false
      };
      fileData.messages.push(newMessage);
      
      // Update conversation last message
      const conv = fileData.conversations.find(c => c._id === conversationId);
      if (conv) {
        conv.lastMessage = content;
        conv.lastMessageAt = new Date();
      }
      writeData(fileData);
      
      // Emit to room
      io.to(conversationId).emit('new-message', {
        conversationId,
        message: newMessage
      });
    });

    socket.on('typing-start', ({ conversationId, userId, name }) => {
      socket.to(conversationId).emit('user-typing', { userId, name, isTyping: true });
    });
    
    socket.on('typing-end', ({ conversationId, userId }) => {
      socket.to(conversationId).emit('user-typing', { userId, isTyping: false });
    });

    socket.on('disconnect', () => {
      if (socket.userId) {
        users.delete(socket.userId);
        
        // Update offline status
        const data = readData();
        const user = data.users.find(u => u._id === socket.userId);
        if (user) {
          user.onlineStatus = false;
          user.lastSeen = new Date();
          writeData(data);
        }
        socket.broadcast.emit('user-offline', { userId: socket.userId });
      }
      userRooms.delete(socket.id);
    });
  });

  const PORT = process.env.PORT || 3000;
  server.listen(PORT, () => console.log(`🚀 Server ready at http://localhost:${PORT}`));
});