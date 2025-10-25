import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_URL } from '../config';

const api = axios.create({ baseURL: API_URL });

export default function Learn() {
  const [question, setQuestion] = useState(null);
  const [result, setResult] = useState(null);
  const [userId, setUserId] = useState('');

  useEffect(() => {
    const id = localStorage.getItem('uid') || '';
    setUserId(id);
    next();
  }, []);

  const next = async () => {
    const { data } = await api.get('/api/quiz');
    setQuestion(data);
    setResult(null);
  };

  const submit = async (idx) => {
    if (!userId) {
      alert('Login on Home first.');
      return;
    }
    const { data } = await api.post('/api/quiz/answer', { id: question.id, choice: idx }, { headers: { 'x-user-id': userId } });
    setResult(data);
  };

  return (
    <div>
      <h2>Learn</h2>
      {!question ? (
        <div>Loading...</div>
      ) : (
        <div>
          <div style={{ marginBottom: 8 }}><strong>{question.topic}</strong></div>
          <div style={{ marginBottom: 12 }}>{question.question}</div>
          {question.options.map((o, i) => (
            <button key={i} onClick={() => submit(i)} style={{ display: 'block', marginBottom: 8 }}>{o}</button>
          ))}
          {result && (
            <div style={{ marginTop: 12 }}>
              {result.correct ? 'Correct! +' + (question.reward) + ' cash' : 'Not quite'}
              <div>XP: {result.xp} | Cash: ${result.cash}</div>
              <button onClick={next}>Next</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
