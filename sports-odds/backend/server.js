require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const matchRoutes = require('./routes/matches');
const favoritesRoutes = require('./routes/favorites');
const agentRoutes = require('./routes/agent');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000' }));
app.use(express.json());

// Rate limiting
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200 });
app.use('/api/', limiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/favorites', favoritesRoutes);
app.use('/api/agent', agentRoutes);

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', service: 'sports-odds-api' }));

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

app.listen(PORT, () => console.log(`🚀 Backend running on port ${PORT}`));

module.exports = app;
