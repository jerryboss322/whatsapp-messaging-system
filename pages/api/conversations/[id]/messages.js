const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');

const DATA_FILE = path.join(process.cwd(), 'data.json');

function readData() {
  const data = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(data);
}

export default async function handler(req, res) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  
  try {
    jwt.verify(token, process.env.JWT_SECRET);
  } catch(e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
  
  const { id } = req.query;
  const data = readData();
  const messages = data.messages.filter(m => m.conversationId === id).sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  
  res.json(messages);
}