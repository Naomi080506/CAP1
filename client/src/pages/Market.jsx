import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { API_URL } from '../config';
import { socket } from '../socket';

const api = axios.create({ baseURL: API_URL });

export default function Market() {
  const [prices, setPrices] = useState({});

  useEffect(() => {
    api.get('/api/market').then(({ data }) => setPrices(data.prices));
    const onPrices = (p) => setPrices(p);
    socket.on('prices', onPrices);
    return () => socket.off('prices', onPrices);
  }, []);

  return (
    <div>
      <h2>Market</h2>
      <table>
        <thead>
          <tr><th>Symbol</th><th>Price</th></tr>
        </thead>
        <tbody>
          {Object.entries(prices).map(([s, p]) => (
            <tr key={s}><td>{s}</td><td>${p}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
