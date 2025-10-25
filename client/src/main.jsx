import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Market from './pages/Market.jsx';
import Learn from './pages/Learn.jsx';
import Battle from './pages/Battle.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Portfolios from './pages/Portfolios.jsx';
import Competition from './pages/Competition.jsx';

function App() {
  return (
    <BrowserRouter>
      <div style={{ fontFamily: 'sans-serif', padding: 16 }}>
        <nav style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
          <Link to="/">Home</Link>
          <Link to="/market">Market</Link>
          <Link to="/learn">Learn</Link>
          <Link to="/battle">Trivia Battle</Link>
          <Link to="/leaderboard">Leaderboard</Link>
          <Link to="/portfolios">Portfolios</Link>
          <Link to="/competition">Competition</Link>
        </nav>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/market" element={<Market />} />
          <Route path="/learn" element={<Learn />} />
          <Route path="/battle" element={<Battle />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/portfolios" element={<Portfolios />} />
          <Route path="/competition" element={<Competition />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')).render(<App />);
