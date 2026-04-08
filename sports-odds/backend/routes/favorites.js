const express = require('express');
const { pool } = require('../models/db');
const { authenticateToken } = require('../middleware/auth');
const { generateOddsBatch } = require('../services/oddsService');

const router = express.Router();

// GET /api/favorites - get user's favorites with odds
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT m.* FROM matches m
      INNER JOIN favorites f ON f.match_id = m.id
      WHERE f.user_id = $1
      ORDER BY m.start_time ASC
    `, [req.user.id]);

    const matches = result.rows;
    const oddsMap = await generateOddsBatch(matches);

    const enriched = matches.map(match => ({
      match_id: match.id,
      sport: match.sport,
      league: match.league,
      teams: `${match.team_a} vs ${match.team_b}`,
      team_a: match.team_a,
      team_b: match.team_b,
      start_time: match.start_time,
      status: match.status,
      odds: oddsMap[match.id]?.odds || null,
      probabilities: {
        teamA: oddsMap[match.id]?.teamA_win_prob,
        teamB: oddsMap[match.id]?.teamB_win_prob,
        draw: oddsMap[match.id]?.draw_prob,
      },
      is_favorite: true,
    }));

    res.json({ favorites: enriched, count: enriched.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/favorites/:matchId - add to favorites
router.post('/:matchId', authenticateToken, async (req, res) => {
  try {
    await pool.query(
      'INSERT INTO favorites (user_id, match_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [req.user.id, req.params.matchId]
    );
    res.status(201).json({ message: 'Added to favorites', match_id: req.params.matchId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/favorites/:matchId - remove from favorites
router.delete('/:matchId', authenticateToken, async (req, res) => {
  try {
    await pool.query(
      'DELETE FROM favorites WHERE user_id = $1 AND match_id = $2',
      [req.user.id, req.params.matchId]
    );
    res.json({ message: 'Removed from favorites', match_id: req.params.matchId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
