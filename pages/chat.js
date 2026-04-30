import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import dynamic from 'next/dynamic';

// Disable SSR for socket-dependent components
const ChatComponent = () => {
  const { user, token } = useAuth();
  const [socket, setSocket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [conversationId, setConversationId] = useState(null);
  const [typing, setTyping] = useState(false);
  const [otherTyping, setOtherTyping] = useState(false);

  useEffect(() => {
    if (!user || typeof window === 'undefined') return;
    
    import('socket.io-client').then((io) => {
      const s = io.default();
      setSocket(s);
      s.emit('user-connected', user.id);
      
      return () => s.disconnect();
    });
  }, [user]);

  useEffect(() => {
    if (!conversationId || !socket) return;
    
    socket.emit('join-conversation', conversationId);
    fetch(`/api/conversations/${conversationId}/messages`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => res.json()).then(setMessages);
    
    socket.on('new-message', (msg) => setMessages(prev => [...prev, msg.message]));
    socket.on('user-typing', ({ isTyping }) => setOtherTyping(isTyping));
    
    return () => socket.off('new-message');
  }, [conversationId, socket]);

  useEffect(() => {
    if (!user || !token) return;
    
    fetch('/api/conversations', {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => res.json()).then(data => {
      if (data.length > 0) setConversationId(data[0]._id);
    });
  }, [user, token]);

  const sendMessage = () => {
    if (!input.trim() || !socket) return;
    socket.emit('send-message', { 
      conversationId, 
      content: input, 
      senderId: user.id, 
      recipientId: 'adminId', 
      type: 'text' 
    });
    setInput('');
  };

  const handleTyping = (e) => {
    setInput(e.target.value);
    if (!typing && socket) {
      setTyping(true);
      socket.emit('typing-start', { conversationId, userId: user.id, name: user.name });
    }
    clearTimeout(window.typingTimeout);
    window.typingTimeout = setTimeout(() => {
      setTyping(false);
      socket?.emit('typing-end', { conversationId, userId: user.id });
    }, 1000);
  };

  if (!user) return <div>Loading...</div>;

  return (
    <div>
      <h2>Chat with Admin</h2>
      <div className="messages">
        {messages.map(m => (
          <div key={m._id}>
            <b>{m.senderId === user.id ? 'You' : 'Admin'}:</b> {m.content}
          </div>
        ))}
      </div>
      {otherTyping && <small>Admin is typing...</small>}
      <input 
        value={input} 
        onChange={handleTyping} 
        onKeyDown={e => e.key === 'Enter' && sendMessage()} 
      />
      <button onClick={sendMessage}>Send</button>
    </div>
  );
};

export default dynamic(() => Promise.resolve(ChatComponent), { ssr: false });