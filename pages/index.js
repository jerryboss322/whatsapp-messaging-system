import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useRouter } from 'next/router';
export default function Home() {
  const { login, register } = useAuth();
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLogin) await login(email, password);
    else await register(name, email, password);
    router.push('/chat');
  };
  return (
    <div className="container"><form onSubmit={handleSubmit}>
      <h1>{isLogin ? 'Login' : 'Register'}</h1>
      {!isLogin && <input placeholder="Name" value={name} onChange={e=>setName(e.target.value)} required />}
      <input type="email" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} required />
      <input type="password" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} required />
      <button type="submit">{isLogin ? 'Login' : 'Register'}</button>
      <p onClick={()=>setIsLogin(!isLogin)}>{isLogin ? 'Create account' : 'Already have an account?'}</p>
    </form></div>
  );
}