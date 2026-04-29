const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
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
  if (req.method !== 'POST') return res.status(405).end();
  
  const { name, email, password } = req.body;
  const data = readData();
  
  const existing = data.users.find(u => u.email === email);
  if (existing) return res.status(400).json({ error: 'Email exists' });
  
  const hashed = await bcrypt.hash(password, 10);
  const user = {
    _id: Date.now().toString(),
    name,
    email,
    password: hashed,
    role: 'buyer',
    onlineStatus: false,
    createdAt: new Date()
  };
  
  data.users.push(user);
  writeData(data);
  
  const token = jwt.sign({ userId: user._id, email: user.email, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.status(201).json({ token, user: { id: user._id, name, email, role: user.role } });
}