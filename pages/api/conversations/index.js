const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');

const DATA_FILE = path.join(process.cwd(), 'data.json');

function readData() {
  const data = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(data);
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

export default async function handler(req, res) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch(e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
  
  const userId = decoded.userId;
  const data = readData();
  
  // Get or create conversation (buyer with admin)
  const user = data.users.find(u => u._id === userId);
  let conversations = data.conversations.filter(c => c.participants.includes(userId));
  
  if (conversations.length === 0 && user.role === 'buyer') {
    const admin = data.users.find(u => u.role === 'admin');
    if (admin) {
      const newConv = {
        _id: 'conv_' + Date.now(),
        participants: [userId, admin._id],
        buyerId: userId,
        adminId: admin._id,
        lastMessage: '',
        lastMessageAt: new Date(),
        createdAt: new Date()
      };
      data.conversations.push(newConv);
      writeData(data);
      conversations = [newConv];
    }
  }
  
  // Populate participant names
  const enriched = conversations.map(c => ({
    ...c,
    buyerId: data.users.find(u => u._id === c.buyerId),
    participants: c.participants.map(p => data.users.find(u => u._id === p))
  }));
  
  res.json(enriched);
}