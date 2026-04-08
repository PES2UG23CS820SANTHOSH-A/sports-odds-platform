const express = require('express');
const { pool } = require('../models/db');
const { authenticateToken } = require('../middleware/auth');
const { generateOddsBatch, generateOddsForMatch } = require('../services/oddsService');

const router = express.Router();

// GET /api/matches - list all matches with AI-generated odds
router.get('/', async (req, res) => {
  try {
    const { sport, league, status = 'upcoming' } = req.query;
    let query = 'SELECT * FROM matches WHERE 1=1';
    const params = [];

    if (sport) { params.push(sport); query += ` AND sport = $${params.length}`; }
    if (league) { params.push(league); query += ` AND league = $${params.length}`; }
    if (status) { params.push(status); query += ` AND status = $${params.length}`; }

    query += ' ORDER BY start_time ASC';

    const result = await pool.query(query, params);
    const matches = result.rows;

    // Batch generate odds for all matches (with caching)
    const oddsMap = await generateOddsBatch(matches);

    const enrichedMatches = matches.map(match => ({
      match_id: match.id,
      sport: match.sport,
      league: match.league,
      teams: `${match.team_a} vs ${match.team_b}`,
      team_a: match.team_a,
      team_b: match.team_b,
      team_a_rating: match.team_a_rating,
      team_b_rating: match.team_b_rating,
      start_time: match.start_time,
      status: match.status,
      odds: oddsMap[match.id]?.odds || null,
      probabilities: {
        teamA: oddsMap[match.id]?.teamA_win_prob || null,
        teamB: oddsMap[match.id]?.teamB_win_prob || null,
        draw: oddsMap[match.id]?.draw_prob || null,
      },
      confidence: oddsMap[match.id]?.confidence || null,
      odds_generated_at: oddsMap[match.id]?.generated_at || null,
    }));

    res.json({ matches: enrichedMatches, count: enrichedMatches.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/matches/:id - single match with odds
router.get('/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM matches WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Match not found' });

    const match = result.rows[0];
    const oddsData = await generateOddsForMatch(match);

    res.json({
      match_id: match.id,
      sport: match.sport,
      league: match.league,
      teams: `${match.team_a} vs ${match.team_b}`,
      team_a: match.team_a,
      team_b: match.team_b,
      team_a_rating: match.team_a_rating,
      team_b_rating: match.team_b_rating,
      start_time: match.start_time,
      status: match.status,
      odds: oddsData?.odds || null,
      probabilities: {
        teamA: oddsData?.teamA_win_prob,
        teamB: oddsData?.teamB_win_prob,
        draw: oddsData?.draw_prob,
      },
      confidence: oddsData?.confidence,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/matches - create a new match (protected)
router.post('/', authenticateToken, async (req, res) => {
  const { sport, league, team_a, team_b, team_a_rating, team_b_rating, team_a_wins, team_b_wins, start_time } = req.body;
  if (!sport || !league || !team_a || !team_b || !start_time)
    return res.status(400).json({ error: 'sport, league, team_a, team_b, start_time are required' });

  try {
    const result = await pool.query(
      `INSERT INTO matches (sport, league, team_a, team_b, team_a_rating, team_b_rating, team_a_wins, team_b_wins, start_time)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [sport, league, team_a, team_b, team_a_rating || 50, team_b_rating || 50, team_a_wins || 10, team_b_wins || 10, start_time]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
