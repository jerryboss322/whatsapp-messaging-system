import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useSocket } from '../../hooks/useSocket';
import axios from 'axios';
export default function Admin() {
  const { user, token } = useAuth();
  const socket = useSocket();
  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [otherTyping, setOtherTyping] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState('');
  useEffect(() => {
    if (user?.role !== 'admin') return;
    axios.get('/api/conversations', { headers: { Authorization: `Bearer ${token}` } }).then(res => setConversations(res.data));
  }, [user]);
  useEffect(() => {
    if (!selectedConv) return;
    socket.emit('join-conversation', selectedConv._id);
    axios.get(`/api/conversations/${selectedConv._id}/messages`, { headers: { Authorization: `Bearer ${token}` } }).then(res => setMessages(res.data));
    socket.on('new-message', (msg) => setMessages(prev => [...prev, msg.message]));
    socket.on('user-typing', ({ isTyping }) => setOtherTyping(isTyping));
    return () => socket.off('new-message');
  }, [selectedConv]);
  const sendMessage = () => {
    socket.emit('send-message', { conversationId: selectedConv._id, content: input, senderId: user.id, recipientId: selectedConv.buyerId, type: 'text' });
    setInput('');
  };
  const requestPayment = async () => {
    const res = await axios.post('/api/payments/create-checkout', { conversationId: selectedConv._id, amount: paymentAmount, buyerEmail: selectedConv.buyerEmail }, { headers: { Authorization: `Bearer ${token}` } });
    socket.emit('send-message', { conversationId: selectedConv._id, content: `Payment request: ${res.data.sessionUrl}`, senderId: user.id, recipientId: selectedConv.buyerId, type: 'payment_request' });
  };
  return (
    <div className="admin"><div className="sidebar">{conversations.map(c => <div key={c._id} onClick={()=>setSelectedConv(c)}>Buyer: {c.buyerId?.name}</div>)}</div>
    <div className="chat-area">{selectedConv && (<><div className="messages">{messages.map(m => <div key={m._id}><b>{m.senderId === user.id ? 'You' : 'Buyer'}:</b> {m.content}</div>)}</div>
    {otherTyping && <small>Buyer is typing...</small>}
    <input placeholder="Payment amount" value={paymentAmount} onChange={e=>setPaymentAmount(e.target.value)} /><button onClick={requestPayment}>Request Payment</button>
    <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==='Enter'&&sendMessage()} /><button onClick={sendMessage}>Reply</button></>)}</div></div>);
}