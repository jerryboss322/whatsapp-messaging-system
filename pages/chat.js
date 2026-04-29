import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../hooks/useSocket';
import axios from 'axios';
export default function Chat() {
  const { user, token } = useAuth();
  const socket = useSocket();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [conversationId, setConversationId] = useState(null);
  const [typing, setTyping] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);
  useEffect(() => {
    if (!user) return;
    axios.get('/api/conversations', { headers: { Authorization: `Bearer ${token}` } }).then(res => {
      if (res.data.length === 0) {
        // In a real app, you'd create a conversation by sending the first message
      } else setConversationId(res.data[0]._id);
    });
  }, [user]);
  useEffect(() => {
    if (!conversationId) return;
    socket.emit('join-conversation', conversationId);
    axios.get(`/api/conversations/${conversationId}/messages`, { headers: { Authorization: `Bearer ${token}` } }).then(res => setMessages(res.data));
    socket.on('new-message', (msg) => setMessages(prev => [...prev, msg.message]));
    socket.on('user-typing', ({ isTyping }) => setOtherTyping(isTyping));
    return () => socket.off('new-message');
  }, [conversationId]);
  const sendMessage = () => {
    if (!input.trim()) return;
    socket.emit('send-message', { conversationId, content: input, senderId: user.id, recipientId: 'adminId', type: 'text' });
    setInput('');
  };
  const handleTyping = (e) => {
    setInput(e.target.value);
    if (!typing) { setTyping(true); socket.emit('typing-start', { conversationId, userId: user.id, name: user.name }); }
    clearTimeout(window.typingTimeout);
    window.typingTimeout = setTimeout(() => { setTyping(false); socket.emit('typing-end', { conversationId, userId: user.id }); }, 1000);
  };
  return (
    <div><h2>Chat with Admin</h2>
      <div className="messages">{messages.map(m => <div key={m._id}><b>{m.senderId === user.id ? 'You' : 'Admin'}:</b> {m.content}</div>)}</div>
      {otherTyping && <small>Admin is typing...</small>}
      <input value={input} onChange={handleTyping} onKeyDown={e=>e.key==='Enter'&&sendMessage()} />
      <button onClick={sendMessage}>Send</button>
    </div>
  );
}