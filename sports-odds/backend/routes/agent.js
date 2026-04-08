const express = require('express');
const { pool } = require('../models/db');
const { generateOddsBatch } = require('../services/oddsService');

const router = express.Router();

/**
 * AI Agent with tool-calling approach.
 * Tools available:
 *   - get_all_matches: fetch all upcoming matches with odds
 *   - get_match_by_id: fetch single match odds
 *   - find_closest_odds: find matches with closest win probabilities
 *   - find_highest_confidence: find most predictable match
 *   - find_by_team: search for matches involving a specific team
 */

const agentTools = {
  async get_all_matches() {
    const result = await pool.query('SELECT * FROM matches WHERE status = $1 ORDER BY start_time', ['upcoming']);
    const matches = result.rows;
    const oddsMap = await generateOddsBatch(matches);
    return matches.map(m => ({
      match_id: m.id,
      sport: m.sport,
      league: m.league,
      team_a: m.team_a,
      team_b: m.team_b,
      start_time: m.start_time,
      odds: oddsMap[m.id]?.odds,
      probabilities: {
        teamA: oddsMap[m.id]?.teamA_win_prob,
        teamB: oddsMap[m.id]?.teamB_win_prob,
        draw: oddsMap[m.id]?.draw_prob,
      },
      confidence: oddsMap[m.id]?.confidence,
    }));
  },

  async find_closest_odds(matches) {
    return [...matches].sort((a, b) => {
      const gapA = Math.abs((a.probabilities?.teamA || 0) - (a.probabilities?.teamB || 0));
      const gapB = Math.abs((b.probabilities?.teamA || 0) - (b.probabilities?.teamB || 0));
      return gapA - gapB;
    });
  },

  async find_highest_confidence(matches) {
    return [...matches].sort((a, b) => (b.confidence || 0) - (a.confidence || 0));
  },

  async find_by_team(matches, teamName) {
    const lower = teamName.toLowerCase();
    return matches.filter(m =>
      m.team_a.toLowerCase().includes(lower) || m.team_b.toLowerCase().includes(lower)
    );
  },
};

const processQuery = async (query) => {
  const q = query.toLowerCase();
  const matches = await agentTools.get_all_matches();

  if (matches.length === 0) {
    return { answer: 'No upcoming matches found at this time.', matches: [] };
  }

  // Intent: who is likely to win / favorite
  if (q.includes('likely to win') || q.includes('favorite') || q.includes('who will win')) {
    const sorted = await agentTools.find_highest_confidence(matches);
    const top = sorted[0];
    const favTeam = top.probabilities.teamA > top.probabilities.teamB ? top.team_a : top.team_b;
    const favProb = Math.max(top.probabilities.teamA, top.probabilities.teamB);
    return {
      answer: `In the most decisive upcoming match, **${favTeam}** is the favorite with a **${(favProb * 100).toFixed(1)}%** win probability in ${top.team_a} vs ${top.team_b} (${top.league}).`,
      highlighted_match: top,
      tool_used: 'find_highest_confidence',
    };
  }

  // Intent: close odds / competitive matches
  if (q.includes('close odds') || q.includes('close match') || q.includes('competitive') || q.includes('tight')) {
    const sorted = await agentTools.find_closest_odds(matches);
    const top3 = sorted.slice(0, 3);
    const descriptions = top3.map(m => {
      const pA = (m.probabilities.teamA * 100).toFixed(1);
      const pB = (m.probabilities.teamB * 100).toFixed(1);
      return `**${m.team_a} vs ${m.team_b}** (${pA}% vs ${pB}%, ${m.league})`;
    });
    return {
      answer: `The most evenly-matched upcoming matches are:\n${descriptions.map((d, i) => `${i + 1}. ${d}`).join('\n')}`,
      highlighted_matches: top3,
      tool_used: 'find_closest_odds',
    };
  }

  // Intent: most predictable / highest confidence
  if (q.includes('predictable') || q.includes('certain') || q.includes('sure') || q.includes('confident')) {
    const sorted = await agentTools.find_highest_confidence(matches);
    const top = sorted[0];
    const favTeam = top.probabilities.teamA > top.probabilities.teamB ? top.team_a : top.team_b;
    return {
      answer: `The most predictable match is **${top.team_a} vs ${top.team_b}** (${top.league}). **${favTeam}** has a strong edge with ${(Math.max(top.probabilities.teamA, top.probabilities.teamB) * 100).toFixed(1)}% win probability. Confidence score: ${(top.confidence * 100).toFixed(1)}%.`,
      highlighted_match: top,
      tool_used: 'find_highest_confidence',
    };
  }

  // Intent: search by team
  const teamMatch = q.match(/(?:matches? (?:for|with|involving|about)|find|show) (.+)/);
  if (teamMatch) {
    const teamName = teamMatch[1].trim();
    const found = await agentTools.find_by_team(matches, teamName);
    if (found.length > 0) {
      return {
        answer: `Found ${found.length} match(es) involving "${teamName}".`,
        highlighted_matches: found,
        tool_used: 'find_by_team',
      };
    }
  }

  // Intent: summary / overview
  if (q.includes('summary') || q.includes('overview') || q.includes('all matches') || q.includes('list')) {
    const lines = matches.map(m => {
      const favTeam = m.probabilities.teamA > m.probabilities.teamB ? m.team_a : m.team_b;
      const prob = Math.max(m.probabilities.teamA, m.probabilities.teamB);
      return `• **${m.team_a} vs ${m.team_b}** (${m.league}) — ${favTeam} favored at ${(prob * 100).toFixed(0)}%`;
    });
    return {
      answer: `Here are all upcoming matches with AI-generated odds:\n\n${lines.join('\n')}`,
      all_matches: matches,
      tool_used: 'get_all_matches',
    };
  }

  // Default: general analysis
  const sorted = await agentTools.find_highest_confidence(matches);
  const top = sorted[0];
  const favTeam = top.probabilities.teamA > top.probabilities.teamB ? top.team_a : top.team_b;
  return {
    answer: `I found **${matches.length} upcoming matches**. The most decisive is **${top.team_a} vs ${top.team_b}** where **${favTeam}** is favored. Ask me: "who is likely to win?", "show me close matches", "most predictable match", or "find matches for [team name]".`,
    matches_count: matches.length,
    tool_used: 'get_all_matches',
  };
};

// POST /api/agent/query
router.post('/query', async (req, res) => {
  const { query } = req.body;
  if (!query) return res.status(400).json({ error: 'query is required' });

  try {
    const result = await processQuery(query);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Agent query failed', message: err.message });
  }
});

module.exports = router;
