import express from 'express';
import http from 'http';
import cors from 'cors';
import { Server } from 'socket.io';

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

// Health check
app.get('/health', (_req, res) => res.json({ ok: true }));

// In-memory stores
const users = new Map(); // userId -> { id, name, cash, xp, wins }
const portfolios = new Map(); // userId -> [{ id, name, cash, holdings: { [symbol]: { shares, avgPrice } } }]
const leaderboard = []; // computed periodically

// Simple mock market prices
const prices = new Map([['AAPL', 180], ['MSFT', 410], ['AMZN', 170], ['GOOGL', 145], ['TSLA', 210], ['NVDA', 1130], ['META', 325]]);

// Helpers
function portfolioValue(portfolio) {
  let total = portfolio.cash || 0;
  for (const [symbol, position] of Object.entries(portfolio.holdings || {})) {
    const last = prices.get(symbol) || 0;
    total += (position.shares || 0) * last;
  }
  return Number(total.toFixed(2));
}

// Broadcast price ticks
setInterval(() => {
  for (const [sym, p] of prices) {
    const change = (Math.random() - 0.5) * 2;
    const next = Math.max(1, Number((p + change).toFixed(2)));
    prices.set(sym, next);
  }
  io.emit('prices', Object.fromEntries(prices));

  // Competition live board broadcast
  if (competition.participants.size > 0) {
    const board = buildCompetitionBoard();
    io.emit('competition:leaderboard', board);
  }
}, 1500);

// Auth-lite
app.post('/api/login', (req, res) => {
  const { name } = req.body || {};
  if (!name) return res.status(400).json({ error: 'name required' });
  const id = 'u_' + Math.random().toString(36).slice(2, 9);
  const user = { id, name, cash: 10000, xp: 0, wins: 0 };
  users.set(id, user);
  portfolios.set(id, []);
  res.json(user);
});

// Market endpoints
app.get('/api/market', (_req, res) => {
  res.json({ prices: Object.fromEntries(prices) });
});

// Leaderboard (wins)
app.get('/api/leaderboard', (_req, res) => {
  const data = Array.from(users.values()).sort((a, b) => b.wins - a.wins).slice(0, 50);
  res.json({ leaderboard: data });
});

// Portfolio CRUD
app.get('/api/portfolios', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId || !users.has(userId)) return res.status(401).json({ error: 'unauthorized' });
  res.json({ portfolios: portfolios.get(userId) });
});

app.post('/api/portfolios', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId || !users.has(userId)) return res.status(401).json({ error: 'unauthorized' });
  const { name } = req.body || {};
  const list = portfolios.get(userId);
  const id = 'p_' + Math.random().toString(36).slice(2, 9);
  const pf = { id, name: name || 'My Portfolio', cash: 10000, holdings: {} };
  list.push(pf);
  res.json(pf);
});

app.delete('/api/portfolios/:id', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId || !users.has(userId)) return res.status(401).json({ error: 'unauthorized' });
  const list = portfolios.get(userId);
  const idx = list.findIndex(p => p.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'not found' });
  list.splice(idx, 1);
  res.json({ ok: true });
});

// Trading
app.post('/api/trade', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId || !users.has(userId)) return res.status(401).json({ error: 'unauthorized' });
  const { portfolioId, symbol, shares, side } = req.body || {};
  const price = prices.get(symbol);
  if (!price) return res.status(400).json({ error: 'bad symbol' });
  const list = portfolios.get(userId);
  const pf = list.find(p => p.id === portfolioId);
  if (!pf) return res.status(404).json({ error: 'portfolio not found' });
  const qty = Math.max(1, Math.floor(Number(shares || 0)));
  if (side === 'buy') {
    const cost = qty * price;
    if (pf.cash < cost) return res.status(400).json({ error: 'insufficient cash' });
    pf.cash -= cost;
    const h = pf.holdings[symbol] || { shares: 0, avgPrice: price };
    const totalCost = h.shares * h.avgPrice + cost;
    const totalShares = h.shares + qty;
    pf.holdings[symbol] = { shares: totalShares, avgPrice: Number((totalCost / totalShares).toFixed(2)) };
  } else if (side === 'sell') {
    const h = pf.holdings[symbol];
    if (!h || h.shares < qty) return res.status(400).json({ error: 'insufficient shares' });
    h.shares -= qty;
    pf.cash += qty * price;
    if (h.shares === 0) delete pf.holdings[symbol];
  } else {
    return res.status(400).json({ error: 'bad side' });
  }
  res.json({ portfolio: pf });
});

// Quiz basics
const quizBank = [
  { id: 'q1', topic: 'Compound Interest', question: 'What does compound interest mean?', options: ['Interest on initial principal only', 'Interest on principal and accumulated interest', 'A fixed return each year', 'Fees charged by brokers'], answer: 1, xp: 10, reward: 200 },
  { id: 'q2', topic: 'Index Funds', question: 'An index fund aims to?', options: ['Beat the market using active picks', 'Match a market index performance', 'Eliminate all risk', 'Invest only in bonds'], answer: 1, xp: 10, reward: 200 },
  { id: 'q3', topic: 'Risk', question: 'Higher potential returns usually come with?', options: ['Lower risk', 'No risk', 'Higher risk', 'Guaranteed outcome'], answer: 2, xp: 10, reward: 200 }
];

// Extra topics (MVP breadth)
quizBank.push(
  { id: 'q4', topic: 'Emergency Funds', question: 'A typical emergency fund covers how many months of expenses?', options: ['1-2', '3-6', '9-12', '18+'], answer: 1, xp: 10, reward: 200 },
  { id: 'q5', topic: 'Tax-Advantaged Accounts', question: 'Which has tax-free withdrawals in retirement?', options: ['Traditional IRA', 'Roth IRA', '401(k)', 'HSA always'], answer: 1, xp: 10, reward: 200 },
  { id: 'q6', topic: 'Index Funds vs Stocks', question: 'Index funds generally offer:', options: ['Higher fees', 'Lower diversification', 'Lower fees and diversification', 'Guaranteed higher returns'], answer: 2, xp: 10, reward: 200 },
  { id: 'q7', topic: 'Risk Management', question: 'Best single action to reduce unsystematic risk?', options: ['Leverage', 'Diversification', 'Day trading', 'Stop-loss only'], answer: 1, xp: 10, reward: 200 },
  { id: 'q8', topic: 'Market Fundamentals', question: 'Market cap equals:', options: ['Price x Earnings', 'Price x Shares Outstanding', 'Assets - Liabilities', 'Revenue x Price'], answer: 1, xp: 10, reward: 200 },
  { id: 'q9', topic: 'Trading Costs', question: 'Expense ratio refers to:', options: ['Broker commissions', 'Fund annual operating costs', 'Bid-ask spread', 'Taxes'], answer: 1, xp: 10, reward: 200 },
  { id: 'q10', topic: 'Investment Psychology', question: 'Loss aversion means investors:', options: ['Prefer gains to losses equally', 'Hate losses more than they like gains', 'Ignore losses', 'Love volatility'], answer: 1, xp: 10, reward: 200 },
  { id: 'q11', topic: 'Retirement Planning', question: 'The 4% rule suggests withdrawing:', options: ['4% monthly', '4% annually of portfolio', '4% once at retirement', '4% only from bonds'], answer: 1, xp: 10, reward: 200 },
  { id: 'q12', topic: 'Budgeting', question: '50/30/20 rule allocates 50% to:', options: ['Savings', 'Needs', 'Wants', 'Debt'], answer: 1, xp: 10, reward: 200 },
  { id: 'q13', topic: 'Debt Management', question: 'Debt avalanche prioritizes:', options: ['Smallest balance', 'Highest interest rate', 'Oldest debt', 'Newest debt'], answer: 1, xp: 10, reward: 200 },
  { id: 'q14', topic: 'Credit', question: 'Largest factor in credit score is:', options: ['Credit mix', 'New credit', 'Payment history', 'Length of credit'], answer: 2, xp: 10, reward: 200 },
  { id: 'q15', topic: 'Economics', question: 'Inflation generally does what to bond prices?', options: ['Raises them', 'Lowers them', 'No effect', 'Doubles them'], answer: 1, xp: 10, reward: 200 },
  { id: 'q16', topic: 'Investment Vehicles', question: 'ETF stands for:', options: ['Equity Transfer Fund', 'Exchange-Traded Fund', 'Equity Traded Facility', 'Electronic Trade Fund'], answer: 1, xp: 10, reward: 200 },
  { id: 'q17', topic: 'Trading Basics', question: 'Limit order means:', options: ['Execute at any price', 'Execute at a specified price or better', 'Execute immediately', 'Cancel after hours'], answer: 1, xp: 10, reward: 200 }
);

app.get('/api/quiz', (_req, res) => {
  const q = quizBank[Math.floor(Math.random() * quizBank.length)];
  const { answer, ...rest } = q;
  res.json(rest);
});

app.post('/api/quiz/answer', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId || !users.has(userId)) return res.status(401).json({ error: 'unauthorized' });
  const { id, choice } = req.body || {};
  const q = quizBank.find(x => x.id === id);
  if (!q) return res.status(404).json({ error: 'not found' });
  const correct = Number(choice) === q.answer;
  const user = users.get(userId);
  if (correct) {
    user.xp += q.xp;
    user.cash += q.reward;
  }
  res.json({ correct, xp: user.xp, cash: user.cash });
});

// Battle lobby
const lobby = new Set(); // userIds waiting
const battles = new Map(); // battleId -> { players: [userId, userId], scores: { id: points }, active: bool }

// Portfolio competition (simple global pool)
const competition = {
  participants: new Map(), // userId -> { portfolioId, startValue, joinedAt }
};

function buildCompetitionBoard() {
  const rows = [];
  for (const [userId, entry] of competition.participants) {
    const pfs = portfolios.get(userId) || [];
    const pf = pfs.find(p => p.id === entry.portfolioId);
    if (!pf) continue;
    const current = portfolioValue(pf);
    const start = entry.startValue || 1; // avoid divide by zero
    const ret = ((current - start) / start) * 100;
    rows.push({
      userId,
      name: users.get(userId)?.name || 'User',
      portfolioId: pf.id,
      currentValue: Number(current.toFixed(2)),
      startValue: Number(start.toFixed(2)),
      returnPct: Number(ret.toFixed(2))
    });
  }
  rows.sort((a, b) => b.returnPct - a.returnPct);
  return rows.slice(0, 50);
}

// Competition endpoints
app.post('/api/competition/join', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId || !users.has(userId)) return res.status(401).json({ error: 'unauthorized' });
  const { portfolioId } = req.body || {};
  const list = portfolios.get(userId) || [];
  const pf = list.find(p => p.id === portfolioId);
  if (!pf) return res.status(404).json({ error: 'portfolio not found' });
  const start = portfolioValue(pf);
  competition.participants.set(userId, { portfolioId, startValue: start, joinedAt: Date.now() });
  const board = buildCompetitionBoard();
  io.emit('competition:leaderboard', board);
  res.json({ ok: true, board });
});

app.post('/api/competition/leave', (req, res) => {
  const userId = req.headers['x-user-id'];
  if (!userId || !users.has(userId)) return res.status(401).json({ error: 'unauthorized' });
  competition.participants.delete(userId);
  const board = buildCompetitionBoard();
  io.emit('competition:leaderboard', board);
  res.json({ ok: true, board });
});

app.get('/api/competition/board', (_req, res) => {
  res.json({ board: buildCompetitionBoard() });
});

io.on('connection', (socket) => {
  socket.on('join', ({ userId }) => {
    socket.data.userId = userId;
    socket.join(userId);
  });

  socket.on('battle:queue', () => {
    const userId = socket.data.userId;
    if (!userId) return;
    lobby.add(userId);
    // try match
    if (lobby.size >= 2) {
      const [a, b] = Array.from(lobby).slice(0, 2);
      lobby.delete(a); lobby.delete(b);
      const battleId = 'b_' + Math.random().toString(36).slice(2, 9);
      battles.set(battleId, { players: [a, b], scores: { [a]: 0, [b]: 0 }, active: true });
      io.to(a).emit('battle:start', { battleId, opponent: users.get(b)?.name || 'Opponent' });
      io.to(b).emit('battle:start', { battleId, opponent: users.get(a)?.name || 'Opponent' });
      // send first question
      const q = quizBank[Math.floor(Math.random() * quizBank.length)];
      const { answer, ...rest } = q;
      io.to(a).emit('battle:question', { battleId, ...rest });
      io.to(b).emit('battle:question', { battleId, ...rest });
    }
  });

  socket.on('battle:answer', ({ battleId, questionId, choice }) => {
    const userId = socket.data.userId;
    const battle = battles.get(battleId);
    if (!battle || !battle.active) return;
    const q = quizBank.find(x => x.id === questionId);
    if (!q) return;
    const correct = Number(choice) === q.answer;
    if (correct) {
      battle.scores[userId] = (battle.scores[userId] || 0) + 1;
    }
    // next question or end
    const total = Object.values(battle.scores).reduce((a, b) => a + b, 0);
    if (total >= 5) {
      battle.active = false;
      const [p1, p2] = battle.players;
      const s1 = battle.scores[p1] || 0; const s2 = battle.scores[p2] || 0;
      let winner = null;
      if (s1 !== s2) winner = s1 > s2 ? p1 : p2;
      if (winner) {
        const user = users.get(winner);
        if (user) { user.cash += 1000; user.wins += 1; }
      }
      io.to(p1).emit('battle:end', { battleId, scores: battle.scores, winner });
      io.to(p2).emit('battle:end', { battleId, scores: battle.scores, winner });
      io.emit('leaderboard', Array.from(users.values()).sort((a,b)=>b.wins-a.wins).slice(0, 20));
    } else {
      const nq = quizBank[Math.floor(Math.random() * quizBank.length)];
      const { answer, ...rest } = nq;
      const [p1, p2] = battle.players;
      io.to(p1).emit('battle:question', { battleId, ...rest });
      io.to(p2).emit('battle:question', { battleId, ...rest });
    }
  });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log('Server listening on', PORT);
});
