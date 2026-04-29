import jwt from 'jsonwebtoken';
export function signToken(userId, email, role) {
  return jwt.sign({ userId, email, role }, process.env.JWT_SECRET, { expiresIn: '7d' });
}
export function verifyToken(token) {
  try { return jwt.verify(token, process.env.JWT_SECRET); } catch(e) { return null; }
}