import React, { useEffect, useState } from 'react';
import { socket } from '../socket';
import axios from 'axios';
import { API_URL } from '../config';

export default function Leaderboard() {
  const [board, setBoard] = useState([]);

  useEffect(() => {
    // Fetch initial server-side leaderboard (wins)
    axios.get(`${API_URL}/api/leaderboard`).then(({ data }) => setBoard(data.leaderboard || []));
    const onBoard = (data) => setBoard(data);
    socket.on('leaderboard', onBoard);
    return () => socket.off('leaderboard', onBoard);
  }, []);

  return (
    <div>
      <h2>Leaderboard</h2>
      <ol>
        {board.map((u) => (
          <li key={u.id}>{u.name} - Wins: {u.wins} - Cash: ${u.cash}</li>
        ))}
      </ol>
    </div>
  );
}
