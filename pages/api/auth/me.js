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
  
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch(e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
  
  const data = readData();
  const user = data.users.find(u => u._id === decoded.userId);
  if (!user) return res.status(401).json({ error: 'User not found' });
  
  res.json({ user: { id: user._id, name: user.name, email: user.email, role: user.role } });
}