import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_URL } from '../config';
import { socket } from '../socket';

const api = axios.create({ baseURL: API_URL });

export default function Home() {
  const [user, setUser] = useState(null);
  const [insights, setInsights] = useState([]);
  const [prices, setPrices] = useState({});
  const [question, setQuestion] = useState('');
  const [chat, setChat] = useState([]);

  useEffect(() => {
    const onPrices = (payload) => setPrices(payload);
    socket.on('prices', onPrices);
    return () => { socket.off('prices', onPrices); };
  }, []);

  const login = async () => {
    const name = prompt('Enter your name');
    if (!name) return;
    const { data } = await api.post('/api/login', { name });
    setUser(data);
    localStorage.setItem('uid', data.id);
    socket.emit('join', { userId: data.id });
    setInsights([
      'Diversify across sectors to reduce risk.',
      'Automate your savings to build habits.',
      'Pay yourself first: save before spending.',
      'Review expense ratios on funds you hold.'
    ]);
  };

  const ask = async () => {
    if (!question.trim()) return;
    const response = `Hint: Search for basics on ${question}. Try starting with risk and time horizon.`;
    setChat((c) => [...c, { q: question, a: response }]);
    setQuestion('');
  };

  return (
    <div>
      <h2>Home</h2>
      {!user ? <button onClick={login}>Login</button> : <div>Welcome, {user.name}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12, marginTop: 16 }}>
        {insights.map((t, i) => (
          <div key={i} style={{ border: '1px solid #ddd', padding: 12, borderRadius: 8 }}>{t}</div>
        ))}
        <div style={{ border: '1px solid #ddd', padding: 12, borderRadius: 8 }}>
          <strong>Live Alerts</strong>
          <div style={{ fontSize: 12, marginTop: 8 }}>
            {Object.entries(prices).slice(0, 6).map(([sym, p]) => (
              <div key={sym}>{sym}: ${p}</div>
            ))}
          </div>
        </div>
      </div>

      <div style={{ marginTop: 24 }}>
        <h3>Ask AI</h3>
        <input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask about investing..." />
        <button onClick={ask}>Ask</button>
        <div style={{ marginTop: 12 }}>
          {chat.map((c, i) => (
            <div key={i} style={{ marginBottom: 8 }}>
              <div><strong>You:</strong> {c.q}</div>
              <div><strong>AI:</strong> {c.a}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
