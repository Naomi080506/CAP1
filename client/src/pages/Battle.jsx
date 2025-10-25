import React, { useEffect, useState } from 'react';
import { socket } from '../socket';

export default function Battle() {
  const [userId, setUserId] = useState('');
  const [state, setState] = useState('idle');
  const [battleId, setBattleId] = useState('');
  const [opponent, setOpponent] = useState('');
  const [question, setQuestion] = useState(null);
  const [end, setEnd] = useState(null);

  useEffect(() => {
    const id = localStorage.getItem('uid') || '';
    setUserId(id);

    const onStart = ({ battleId, opponent }) => {
      setState('playing');
      setBattleId(battleId);
      setOpponent(opponent);
    };

    const onQ = (q) => setQuestion(q);
    const onEnd = (res) => { setEnd(res); setState('ended'); };

    socket.on('battle:start', onStart);
    socket.on('battle:question', onQ);
    socket.on('battle:end', onEnd);

    return () => {
      socket.off('battle:start', onStart);
      socket.off('battle:question', onQ);
      socket.off('battle:end', onEnd);
    };
  }, []);

  const join = () => {
    if (!userId) {
      alert('Login on Home first.');
      return;
    }
    socket.emit('join', { userId });
    socket.emit('battle:queue');
    setState('queued');
  };

  const answer = (idx) => {
    if (!question) return;
    socket.emit('battle:answer', { battleId, questionId: question.id, choice: idx });
  };

  return (
    <div>
      <h2>Trivia Battle</h2>
      {state === 'idle' && <button onClick={join}>Find Match</button>}
      {state === 'queued' && <div>Searching for opponent...</div>}
      {state === 'playing' && (
        <div>
          <div>Opponent: {opponent}</div>
          <div style={{ margin: '12px 0' }}><strong>{question?.topic}</strong></div>
          <div style={{ marginBottom: 12 }}>{question?.question}</div>
          {question?.options?.map((o, i) => (
            <button key={i} onClick={() => answer(i)} style={{ display: 'block', marginBottom: 8 }}>{o}</button>
          ))}
        </div>
      )}
      {state === 'ended' && (
        <div>
          <div>Battle ended.</div>
          <div>Winner: {end?.winner === userId ? 'You' : end?.winner ? 'Opponent' : 'Tie'}</div>
          <pre style={{ background: '#f7f7f7', padding: 8 }}>{JSON.stringify(end, null, 2)}</pre>
          <button onClick={() => { setState('idle'); setEnd(null); }}>Play Again</button>
        </div>
      )}
    </div>
  );
}
