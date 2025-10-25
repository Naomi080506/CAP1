import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_URL } from '../config';
import { socket } from '../socket';

const api = axios.create({ baseURL: API_URL });

export default function Competition() {
  const [userId, setUserId] = useState('');
  const [portfolios, setPortfolios] = useState([]);
  const [selected, setSelected] = useState('');
  const [board, setBoard] = useState([]);

  useEffect(() => {
    const uid = localStorage.getItem('uid') || '';
    setUserId(uid);
    if (uid) {
      api.get('/api/portfolios', { headers: { 'x-user-id': uid } }).then(({ data }) => setPortfolios(data.portfolios));
    }
    api.get('/api/competition/board').then(({ data }) => setBoard(data.board));
    const onBoard = (b) => setBoard(b);
    socket.on('competition:leaderboard', onBoard);
    return () => socket.off('competition:leaderboard', onBoard);
  }, []);

  const join = async () => {
    if (!userId || !selected) { alert('Select a portfolio'); return; }
    const { data } = await api.post('/api/competition/join', { portfolioId: selected }, { headers: { 'x-user-id': userId } });
    setBoard(data.board);
  };

  const leave = async () => {
    if (!userId) return;
    const { data } = await api.post('/api/competition/leave', {}, { headers: { 'x-user-id': userId } });
    setBoard(data.board);
  };

  return (
    <div>
      <h2>Portfolio Competition</h2>
      <div style={{ marginBottom: 12 }}>
        <select value={selected} onChange={(e) => setSelected(e.target.value)}>
          <option value="">Select portfolio</option>
          {portfolios.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <button onClick={join} style={{ marginLeft: 8 }}>Join</button>
        <button onClick={leave} style={{ marginLeft: 8 }}>Leave</button>
      </div>
      <table>
        <thead>
          <tr>
            <th>Rank</th>
            <th>User</th>
            <th>Portfolio</th>
            <th>Start Value</th>
            <th>Current Value</th>
            <th>Return %</th>
          </tr>
        </thead>
        <tbody>
          {board.map((r, i) => (
            <tr key={r.userId + r.portfolioId}>
              <td>{i + 1}</td>
              <td>{r.name}</td>
              <td>{r.portfolioId}</td>
              <td>${r.startValue}</td>
              <td>${r.currentValue}</td>
              <td>{r.returnPct}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
