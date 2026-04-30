import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import dynamic from 'next/dynamic';

const AdminComponent = () => {
  const { user, token } = useAuth();
  const [socket, setSocket] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [otherTyping, setOtherTyping] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');

  useEffect(() => {
    if (!user || user.role !== 'admin' || typeof window === 'undefined') return;
    
    import('socket.io-client').then((io) => {
      const s = io.default();
      setSocket(s);
      s.emit('user-connected', user.id);
      return () => s.disconnect();
    });
  }, [user]);

  useEffect(() => {
    if (!user || user.role !== 'admin' || !token) return;
    
    fetch('/api/conversations', {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => res.json()).then(setConversations);
  }, [user, token]);

  useEffect(() => {
    if (!selectedConv || !socket) return;
    
    socket.emit('join-conversation', selectedConv._id);
    fetch(`/api/conversations/${selectedConv._id}/messages`, {
      headers: { Authorization: `Bearer ${token}` }
    }).then(res => res.json()).then(setMessages);
    
    socket.on('new-message', (msg) => setMessages(prev => [...prev, msg.message]));
    socket.on('user-typing', ({ isTyping }) => setOtherTyping(isTyping));
    
    return () => socket.off('new-message');
  }, [selectedConv, socket]);

  const sendMessage = () => {
    if (!input.trim() || !socket) return;
    socket.emit('send-message', {
      conversationId: selectedConv._id,
      content: input,
      senderId: user.id,
      recipientId: selectedConv.buyerId,
      type: 'text'
    });
    setInput('');
  };

  const requestPayment = async () => {
    const res = await fetch('/api/payments/create-checkout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({
        conversationId: selectedConv._id,
        amount: paymentAmount,
        buyerEmail: selectedConv.buyerEmail
      })
    });
    const data = await res.json();
    socket.emit('send-message', {
      conversationId: selectedConv._id,
      content: `Payment request: ${data.sessionUrl}`,
      senderId: user.id,
      recipientId: selectedConv.buyerId,
      type: 'payment_request'
    });
  };

  if (!user || user.role !== 'admin') return <div>Access denied. Admin only.</div>;

  return (
    <div className="admin">
      <div className="sidebar">
        {conversations.map(c => (
          <div key={c._id} onClick={() => setSelectedConv(c)}>
            Buyer: {c.buyerId?.name}
          </div>
        ))}
      </div>
      <div className="chat-area">
        {selectedConv && (
          <>
            <div className="messages">
              {messages.map(m => (
                <div key={m._id}>
                  <b>{m.senderId === user.id ? 'You' : 'Buyer'}:</b> {m.content}
                </div>
              ))}
            </div>
            {otherTyping && <small>Buyer is typing...</small>}
            <input
              placeholder="Payment amount"
              value={paymentAmount}
              onChange={e => setPaymentAmount(e.target.value)}
            />
            <button onClick={requestPayment}>Request Payment</button>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
            />
            <button onClick={sendMessage}>Reply</button>
          </>
        )}
      </div>
    </div>
  );
};

export default dynamic(() => Promise.resolve(AdminComponent), { ssr: false });