const axios = require('axios');
const NodeCache = require('node-cache');
const { pool } = require('../models/db');

const PYTHON_SERVICE_URL = process.env.PYTHON_SERVICE_URL || 'http://localhost:5001';
// Cache odds for 5 minutes (TTL in seconds)
const oddsCache = new NodeCache({ stdTTL: 300, checkperiod: 60 });

/**
 * Generate odds for a single match via Python service.
 * Results are cached in memory AND persisted to DB.
 */
const generateOddsForMatch = async (match) => {
  const cacheKey = `odds_${match.id}`;
  const cached = oddsCache.get(cacheKey);
  if (cached) return cached;

  try {
    const response = await axios.post(`${PYTHON_SERVICE_URL}/generate-odds`, {
      teamA: match.team_a,
      teamB: match.team_b,
      teamA_rating: match.team_a_rating,
      teamB_rating: match.team_b_rating,
      teamA_wins: match.team_a_wins,
      teamB_wins: match.team_b_wins,
    });

    const oddsData = {
      teamA_win_prob: response.data.teamA_win_prob,
      teamB_win_prob: response.data.teamB_win_prob,
      draw_prob: response.data.draw_prob,
      odds: response.data.odds,
      confidence: response.data.confidence,
      generated_at: new Date().toISOString(),
    };

    // Persist to DB cache
    await pool.query(`
      INSERT INTO odds_cache (match_id, team_a_prob, team_b_prob, draw_prob, odds_team_a, odds_team_b, odds_draw, confidence, generated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
      ON CONFLICT (match_id) DO UPDATE SET
        team_a_prob = EXCLUDED.team_a_prob,
        team_b_prob = EXCLUDED.team_b_prob,
        draw_prob = EXCLUDED.draw_prob,
        odds_team_a = EXCLUDED.odds_team_a,
        odds_team_b = EXCLUDED.odds_team_b,
        odds_draw = EXCLUDED.odds_draw,
        confidence = EXCLUDED.confidence,
        generated_at = NOW()
    `, [
      match.id,
      oddsData.teamA_win_prob,
      oddsData.teamB_win_prob,
      oddsData.draw_prob,
      oddsData.odds.teamA,
      oddsData.odds.teamB,
      oddsData.odds.draw,
      oddsData.confidence,
    ]);

    oddsCache.set(cacheKey, oddsData);
    return oddsData;
  } catch (err) {
    console.error(`Failed to generate odds for match ${match.id}:`, err.message);
    // Fallback: try DB cache
    const dbCache = await pool.query('SELECT * FROM odds_cache WHERE match_id = $1', [match.id]);
    if (dbCache.rows.length > 0) {
      const row = dbCache.rows[0];
      return {
        teamA_win_prob: row.team_a_prob,
        teamB_win_prob: row.team_b_prob,
        draw_prob: row.draw_prob,
        odds: { teamA: row.odds_team_a, teamB: row.odds_team_b, draw: row.odds_draw },
        confidence: row.confidence,
        generated_at: row.generated_at,
        source: 'db_cache',
      };
    }
    return null;
  }
};

/**
 * Batch generate odds for multiple matches (single HTTP call to Python)
 */
const generateOddsBatch = async (matches) => {
  const uncachedMatches = [];
  const results = {};

  for (const match of matches) {
    const cacheKey = `odds_${match.id}`;
    const cached = oddsCache.get(cacheKey);
    if (cached) {
      results[match.id] = cached;
    } else {
      uncachedMatches.push(match);
    }
  }

  if (uncachedMatches.length > 0) {
    try {
      const payload = uncachedMatches.map(m => ({
        match_id: m.id,
        teamA: m.team_a,
        teamB: m.team_b,
        teamA_rating: m.team_a_rating,
        teamB_rating: m.team_b_rating,
        teamA_wins: m.team_a_wins,
        teamB_wins: m.team_b_wins,
      }));

      const response = await axios.post(`${PYTHON_SERVICE_URL}/generate-odds/batch`, { matches: payload });
      const batchResults = response.data.results;

      for (const r of batchResults) {
        const oddsData = {
          teamA_win_prob: r.teamA_win_prob,
          teamB_win_prob: r.teamB_win_prob,
          draw_prob: r.draw_prob,
          odds: r.odds,
          confidence: r.confidence,
          generated_at: new Date().toISOString(),
        };
        oddsCache.set(`odds_${r.match_id}`, oddsData);
        results[r.match_id] = oddsData;
      }

      // Persist batch to DB
      for (const r of batchResults) {
        await pool.query(`
          INSERT INTO odds_cache (match_id, team_a_prob, team_b_prob, draw_prob, odds_team_a, odds_team_b, odds_draw, confidence, generated_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
          ON CONFLICT (match_id) DO UPDATE SET
            team_a_prob = EXCLUDED.team_a_prob, team_b_prob = EXCLUDED.team_b_prob,
            draw_prob = EXCLUDED.draw_prob, odds_team_a = EXCLUDED.odds_team_a,
            odds_team_b = EXCLUDED.odds_team_b, odds_draw = EXCLUDED.odds_draw,
            confidence = EXCLUDED.confidence, generated_at = NOW()
        `, [r.match_id, r.teamA_win_prob, r.teamB_win_prob, r.draw_prob, r.odds.teamA, r.odds.teamB, r.odds.draw, r.confidence]);
      }
    } catch (err) {
      console.error('Batch odds generation failed, falling back to individual:', err.message);
      for (const match of uncachedMatches) {
        results[match.id] = await generateOddsForMatch(match);
      }
    }
  }

  return results;
};

module.exports = { generateOddsForMatch, generateOddsBatch };
