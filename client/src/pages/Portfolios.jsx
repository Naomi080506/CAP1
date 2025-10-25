import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { API_URL } from '../config';

const api = axios.create({ baseURL: API_URL });

export default function Portfolios() {
  const [userId, setUserId] = useState('');
  const [list, setList] = useState([]);
  const [prices, setPrices] = useState({});
  const [name, setName] = useState('');
  const [selected, setSelected] = useState(null);
  const [symbol, setSymbol] = useState('AAPL');
  const [shares, setShares] = useState(1);

  useEffect(() => {
    const id = localStorage.getItem('uid') || '';
    setUserId(id);
    refresh(id);
    api.get('/api/market').then(({ data }) => setPrices(data.prices));
  }, []);

  const refresh = async (uid) => {
    if (!uid) return;
    const { data } = await api.get('/api/portfolios', { headers: { 'x-user-id': uid } });
    setList(data.portfolios);
  };

  const createPf = async () => {
    if (!userId) { alert('Login on Home first.'); return; }
    const { data } = await api.post('/api/portfolios', { name }, { headers: { 'x-user-id': userId } });
    setName('');
    refresh(userId);
    setSelected(data.id);
  };

  const del = async (id) => {
    if (!userId) return;
    await api.delete(`/api/portfolios/${id}`, { headers: { 'x-user-id': userId } });
    refresh(userId);
  };

  const trade = async (side) => {
    if (!userId || !selected) return;
    await api.post('/api/trade', { portfolioId: selected, symbol, shares: Number(shares), side }, { headers: { 'x-user-id': userId } });
    refresh(userId);
  };

  const current = useMemo(() => list.find(p => p.id === selected) || null, [list, selected]);
  const availableSymbols = Object.keys(prices);

  return (
    <div>
      <h2>Portfolios</h2>
      <div style={{ marginBottom: 12 }}>
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
        <button onClick={createPf}>Create</button>
      </div>
      <div style={{ display: 'flex', gap: 16 }}>
        <div style={{ minWidth: 240 }}>
          <h3>My Portfolios</h3>
          <ul>
            {list.map(p => (
              <li key={p.id}>
                <button onClick={() => setSelected(p.id)} style={{ marginRight: 8 }}>{p.name}</button>
                <button onClick={() => del(p.id)}>Delete</button>
              </li>
            ))}
          </ul>
        </div>
        <div style={{ flex: 1 }}>
          {current ? (
            <div>
              <div>Cash: ${current.cash.toFixed(2)}</div>
              <div style={{ margin: '12px 0' }}>
                <strong>Holdings</strong>
                <table>
                  <thead><tr><th>Symbol</th><th>Shares</th><th>Avg Price</th><th>Value</th></tr></thead>
                  <tbody>
                    {Object.entries(current.holdings).map(([s, h]) => (
                      <tr key={s}><td>{s}</td><td>{h.shares}</td><td>${h.avgPrice}</td><td>${(h.shares * (prices[s] || 0)).toFixed(2)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <strong>Trade</strong>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 8 }}>
                  <select value={symbol} onChange={(e) => setSymbol(e.target.value)}>
                    {availableSymbols.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <input type="number" value={shares} onChange={(e) => setShares(e.target.value)} min={1} />
                  <button onClick={() => trade('buy')}>Buy</button>
                  <button onClick={() => trade('sell')}>Sell</button>
                </div>
              </div>
            </div>
          ) : (
            <div>Select a portfolio</div>
          )}
        </div>
      </div>
    </div>
  );
}
