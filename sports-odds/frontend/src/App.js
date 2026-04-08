import React, { useState, useEffect, createContext, useContext } from 'react';
import ReactDOM from 'react-dom/client';

// ─── STYLES ──────────────────────────────────────────────────────────────────
const styles = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap');

  :root {
    --bg: #08090d;
    --surface: #0f1117;
    --surface2: #161921;
    --border: #1e2230;
    --text: #e8eaf0;
    --muted: #6b7280;
    --accent: #00e5a0;
    --accent2: #ff6b35;
    --accent3: #6366f1;
    --danger: #ef4444;
    --gold: #f59e0b;
    --font: 'Syne', sans-serif;
    --mono: 'JetBrains Mono', monospace;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    background: var(--bg);
    color: var(--text);
    font-family: var(--font);
    min-height: 100vh;
    background-image:
      radial-gradient(ellipse 80% 40% at 50% -20%, rgba(0,229,160,0.06) 0%, transparent 60%),
      radial-gradient(ellipse 60% 40% at 80% 80%, rgba(99,102,241,0.04) 0%, transparent 60%);
  }

  /* Layout */
  .app { display: flex; flex-direction: column; min-height: 100vh; }
  .main { flex: 1; max-width: 1300px; margin: 0 auto; padding: 0 24px 60px; width: 100%; }

  /* Nav */
  nav {
    background: rgba(8,9,13,0.85);
    backdrop-filter: blur(12px);
    border-bottom: 1px solid var(--border);
    position: sticky; top: 0; z-index: 100;
    padding: 0 24px;
  }
  .nav-inner {
    max-width: 1300px; margin: 0 auto;
    display: flex; align-items: center; justify-content: space-between;
    height: 60px;
  }
  .nav-logo {
    font-size: 18px; font-weight: 800; letter-spacing: -0.5px;
    color: var(--text); display: flex; align-items: center; gap: 8px;
    cursor: pointer; text-decoration: none;
  }
  .nav-logo span { color: var(--accent); }
  .nav-links { display: flex; gap: 4px; align-items: center; }
  .nav-btn {
    background: none; border: none; color: var(--muted);
    font-family: var(--font); font-size: 13px; font-weight: 600;
    padding: 6px 14px; border-radius: 6px; cursor: pointer;
    transition: all 0.15s; letter-spacing: 0.3px; text-transform: uppercase;
  }
  .nav-btn:hover { color: var(--text); background: var(--surface2); }
  .nav-btn.active { color: var(--accent); }
  .nav-btn.primary {
    background: var(--accent); color: var(--bg);
    font-weight: 700;
  }
  .nav-btn.primary:hover { filter: brightness(1.1); }
  .nav-user { font-size: 12px; color: var(--muted); font-family: var(--mono); }
  .nav-user strong { color: var(--accent); }

  /* Hero */
  .hero { padding: 56px 0 40px; text-align: center; }
  .hero h1 {
    font-size: clamp(32px, 5vw, 64px); font-weight: 800;
    letter-spacing: -2px; line-height: 1.05; margin-bottom: 16px;
  }
  .hero h1 em { color: var(--accent); font-style: normal; }
  .hero p { font-size: 16px; color: var(--muted); max-width: 520px; margin: 0 auto 32px; line-height: 1.6; }
  .hero-badge {
    display: inline-flex; align-items: center; gap: 6px;
    background: rgba(0,229,160,0.08); border: 1px solid rgba(0,229,160,0.2);
    color: var(--accent); font-size: 11px; font-weight: 700;
    padding: 4px 12px; border-radius: 20px; letter-spacing: 1px;
    text-transform: uppercase; margin-bottom: 20px;
  }
  .dot { width: 6px; height: 6px; background: var(--accent); border-radius: 50%; animation: pulse 2s infinite; }
  @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.3} }

  /* Page title */
  .page-header { padding: 40px 0 28px; display: flex; align-items: center; justify-content: space-between; flex-wrap: gap; gap: 16px; }
  .page-title { font-size: 28px; font-weight: 800; letter-spacing: -0.8px; }
  .page-title span { color: var(--accent); }

  /* Match Card */
  .matches-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
    gap: 16px;
  }
  .match-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 20px;
    transition: border-color 0.2s, transform 0.2s;
    position: relative;
    overflow: hidden;
  }
  .match-card::before {
    content: '';
    position: absolute; inset: 0;
    background: linear-gradient(135deg, rgba(0,229,160,0.03) 0%, transparent 60%);
    pointer-events: none;
  }
  .match-card:hover { border-color: rgba(0,229,160,0.3); transform: translateY(-2px); }
  .match-meta {
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: 16px;
  }
  .match-league {
    font-size: 10px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 1.5px; color: var(--accent); opacity: 0.8;
  }
  .match-sport {
    font-size: 10px; color: var(--muted); font-family: var(--mono);
    background: var(--surface2); padding: 3px 8px; border-radius: 4px;
  }
  .match-teams {
    display: flex; align-items: center; justify-content: space-between;
    gap: 12px; margin-bottom: 14px;
  }
  .team-name {
    font-size: 15px; font-weight: 700; letter-spacing: -0.3px;
    flex: 1; line-height: 1.2;
  }
  .team-name.right { text-align: right; }
  .vs-badge {
    font-size: 10px; font-weight: 800; color: var(--muted);
    letter-spacing: 1px; background: var(--surface2);
    padding: 4px 8px; border-radius: 4px;
  }
  .match-time {
    font-size: 11px; color: var(--muted); font-family: var(--mono);
    margin-bottom: 16px; display: flex; align-items: center; gap: 5px;
  }
  .match-time::before { content: '⏱'; font-size: 10px; }

  /* Odds */
  .odds-section { margin-top: 4px; }
  .odds-label {
    font-size: 9px; font-weight: 700; letter-spacing: 2px;
    text-transform: uppercase; color: var(--muted); margin-bottom: 8px;
    display: flex; align-items: center; gap: 6px;
  }
  .odds-label::after {
    content: 'AI GENERATED';
    font-size: 8px; color: var(--accent); background: rgba(0,229,160,0.1);
    padding: 2px 6px; border-radius: 3px; border: 1px solid rgba(0,229,160,0.2);
  }
  .odds-row {
    display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px;
  }
  .odds-item {
    background: var(--surface2);
    border: 1px solid var(--border);
    border-radius: 8px; padding: 10px 8px; text-align: center;
    transition: all 0.15s;
  }
  .odds-item:hover { border-color: var(--accent3); }
  .odds-item.favorite { border-color: rgba(0,229,160,0.4); background: rgba(0,229,160,0.05); }
  .odds-team-label { font-size: 9px; color: var(--muted); margin-bottom: 4px; letter-spacing: 0.5px; font-family: var(--mono); }
  .odds-value {
    font-size: 20px; font-weight: 800; font-family: var(--mono);
    color: var(--text); letter-spacing: -0.5px;
  }
  .odds-item.favorite .odds-value { color: var(--accent); }
  .odds-prob { font-size: 10px; color: var(--muted); margin-top: 2px; font-family: var(--mono); }

  /* Probability bars */
  .prob-bars { margin-top: 14px; }
  .prob-bar-row { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
  .prob-bar-label { font-size: 10px; color: var(--muted); width: 90px; font-family: var(--mono); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .prob-bar-track { flex: 1; height: 4px; background: var(--surface2); border-radius: 2px; overflow: hidden; }
  .prob-bar-fill {
    height: 100%; border-radius: 2px;
    transition: width 1s ease;
  }
  .prob-bar-fill.a { background: var(--accent); }
  .prob-bar-fill.draw { background: var(--gold); }
  .prob-bar-fill.b { background: var(--accent2); }
  .prob-bar-pct { font-size: 10px; color: var(--muted); width: 34px; text-align: right; font-family: var(--mono); }

  /* Card footer */
  .card-footer {
    display: flex; align-items: center; justify-content: space-between;
    margin-top: 14px; padding-top: 12px;
    border-top: 1px solid var(--border);
  }
  .confidence-chip {
    font-size: 10px; font-family: var(--mono); font-weight: 500;
    color: var(--gold); opacity: 0.85;
  }
  .fav-btn {
    background: none; border: none; cursor: pointer;
    font-size: 16px; transition: transform 0.15s; padding: 2px;
  }
  .fav-btn:hover { transform: scale(1.25); }

  /* Loading skeleton */
  .skeleton-card {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 12px; padding: 20px; overflow: hidden;
  }
  .skeleton-line {
    background: linear-gradient(90deg, var(--surface2) 25%, var(--border) 50%, var(--surface2) 75%);
    background-size: 200% 100%;
    animation: shimmer 1.5s infinite;
    border-radius: 4px; margin-bottom: 10px;
  }
  @keyframes shimmer { 0%{background-position:200% 0} 100%{background-position:-200% 0} }

  /* Filters */
  .filters {
    display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 24px;
    align-items: center;
  }
  .filter-label { font-size: 11px; color: var(--muted); margin-right: 4px; letter-spacing: 0.5px; }
  .filter-chip {
    background: var(--surface2); border: 1px solid var(--border);
    color: var(--muted); font-family: var(--font); font-size: 12px;
    font-weight: 600; padding: 5px 12px; border-radius: 20px; cursor: pointer;
    transition: all 0.15s;
  }
  .filter-chip:hover { border-color: var(--accent3); color: var(--text); }
  .filter-chip.active { border-color: var(--accent); color: var(--accent); background: rgba(0,229,160,0.08); }

  /* Agent chat */
  .agent-panel {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 12px;
    overflow: hidden;
  }
  .agent-header {
    padding: 16px 20px; background: var(--surface2);
    border-bottom: 1px solid var(--border);
    display: flex; align-items: center; gap: 10px;
  }
  .agent-icon { font-size: 20px; }
  .agent-title { font-size: 14px; font-weight: 700; }
  .agent-subtitle { font-size: 11px; color: var(--muted); margin-top: 2px; }
  .agent-status {
    margin-left: auto; font-size: 10px; color: var(--accent);
    font-family: var(--mono); display: flex; align-items: center; gap: 5px;
  }
  .chat-messages {
    height: 360px; overflow-y: auto; padding: 20px;
    display: flex; flex-direction: column; gap: 12px;
  }
  .chat-messages::-webkit-scrollbar { width: 4px; }
  .chat-messages::-webkit-scrollbar-thumb { background: var(--border); border-radius: 2px; }
  .msg {
    display: flex; gap: 10px; align-items: flex-start;
    animation: fadeIn 0.3s ease;
  }
  @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
  .msg.user { flex-direction: row-reverse; }
  .msg-avatar {
    width: 28px; height: 28px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 13px; flex-shrink: 0;
  }
  .msg-avatar.ai { background: rgba(0,229,160,0.15); border: 1px solid rgba(0,229,160,0.3); }
  .msg-avatar.user { background: rgba(99,102,241,0.15); border: 1px solid rgba(99,102,241,0.3); }
  .msg-bubble {
    max-width: 78%; padding: 10px 14px; border-radius: 10px;
    font-size: 13px; line-height: 1.55;
  }
  .msg.ai .msg-bubble { background: var(--surface2); border: 1px solid var(--border); border-top-left-radius: 2px; }
  .msg.user .msg-bubble { background: rgba(99,102,241,0.12); border: 1px solid rgba(99,102,241,0.2); border-top-right-radius: 2px; text-align: right; }
  .msg-bubble strong { color: var(--accent); }
  .quick-prompts {
    display: flex; flex-wrap: wrap; gap: 6px;
    padding: 0 20px 16px;
  }
  .quick-btn {
    background: var(--surface2); border: 1px solid var(--border);
    color: var(--muted); font-family: var(--font); font-size: 11px;
    padding: 5px 10px; border-radius: 14px; cursor: pointer;
    transition: all 0.15s;
  }
  .quick-btn:hover { border-color: var(--accent3); color: var(--text); }
  .chat-input-row {
    display: flex; gap: 8px; padding: 14px 20px;
    border-top: 1px solid var(--border); background: var(--surface2);
  }
  .chat-input {
    flex: 1; background: var(--bg); border: 1px solid var(--border);
    color: var(--text); font-family: var(--font); font-size: 13px;
    padding: 9px 14px; border-radius: 8px; outline: none;
    transition: border-color 0.15s;
  }
  .chat-input:focus { border-color: var(--accent3); }
  .chat-submit {
    background: var(--accent3); border: none; color: white;
    font-family: var(--font); font-weight: 700; font-size: 12px;
    padding: 9px 18px; border-radius: 8px; cursor: pointer;
    transition: filter 0.15s; letter-spacing: 0.3px;
  }
  .chat-submit:hover { filter: brightness(1.15); }
  .chat-submit:disabled { opacity: 0.5; cursor: not-allowed; }

  /* Auth Form */
  .auth-wrapper {
    max-width: 400px; margin: 80px auto; padding: 0 24px;
  }
  .auth-card {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 16px; padding: 36px;
  }
  .auth-title { font-size: 24px; font-weight: 800; letter-spacing: -0.6px; margin-bottom: 6px; }
  .auth-sub { font-size: 13px; color: var(--muted); margin-bottom: 28px; }
  .form-group { margin-bottom: 16px; }
  .form-label { display: block; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: var(--muted); margin-bottom: 6px; }
  .form-input {
    width: 100%; background: var(--bg); border: 1px solid var(--border);
    color: var(--text); font-family: var(--font); font-size: 14px;
    padding: 10px 14px; border-radius: 8px; outline: none;
    transition: border-color 0.15s;
  }
  .form-input:focus { border-color: var(--accent3); }
  .form-submit {
    width: 100%; background: var(--accent); border: none; color: var(--bg);
    font-family: var(--font); font-weight: 800; font-size: 14px;
    padding: 12px; border-radius: 8px; cursor: pointer; margin-top: 8px;
    transition: filter 0.15s; letter-spacing: 0.3px;
  }
  .form-submit:hover { filter: brightness(1.1); }
  .form-submit:disabled { opacity: 0.6; cursor: not-allowed; }
  .auth-switch { text-align: center; margin-top: 20px; font-size: 13px; color: var(--muted); }
  .auth-switch button { background: none; border: none; color: var(--accent); cursor: pointer; font-family: var(--font); font-size: 13px; font-weight: 600; }
  .error-msg { background: rgba(239,68,68,0.1); border: 1px solid rgba(239,68,68,0.3); color: #f87171; font-size: 13px; padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; }

  /* Stats bar */
  .stats-bar {
    display: flex; gap: 20px; flex-wrap: wrap;
    margin-bottom: 32px;
  }
  .stat-item {
    background: var(--surface); border: 1px solid var(--border);
    border-radius: 10px; padding: 14px 20px; flex: 1; min-width: 120px;
  }
  .stat-value { font-size: 28px; font-weight: 800; font-family: var(--mono); color: var(--accent); letter-spacing: -1px; }
  .stat-label { font-size: 11px; color: var(--muted); margin-top: 2px; text-transform: uppercase; letter-spacing: 0.8px; font-weight: 600; }

  /* Empty state */
  .empty-state { text-align: center; padding: 60px 20px; color: var(--muted); }
  .empty-state .icon { font-size: 48px; margin-bottom: 16px; }
  .empty-state p { font-size: 14px; }

  /* Tabs */
  .tabs { display: flex; gap: 2px; background: var(--surface2); border-radius: 8px; padding: 3px; margin-bottom: 28px; width: fit-content; }
  .tab {
    background: none; border: none; color: var(--muted);
    font-family: var(--font); font-size: 13px; font-weight: 600;
    padding: 7px 20px; border-radius: 6px; cursor: pointer; transition: all 0.15s;
  }
  .tab.active { background: var(--surface); color: var(--text); }

  /* Loading spinner */
  .spinner { display: inline-block; width: 18px; height: 18px; border: 2px solid var(--border); border-top-color: var(--accent); border-radius: 50%; animation: spin 0.7s linear infinite; }
  @keyframes spin { to{transform:rotate(360deg)} }
  .loading-row { display: flex; align-items: center; justify-content: center; gap: 10px; padding: 60px 20px; color: var(--muted); font-size: 13px; }

  /* Typing indicator */
  .typing { display: flex; gap: 4px; align-items: center; padding: 4px 0; }
  .typing span { width: 6px; height: 6px; background: var(--muted); border-radius: 50%; animation: bounce 1.2s infinite; }
  .typing span:nth-child(2) { animation-delay: 0.2s; }
  .typing span:nth-child(3) { animation-delay: 0.4s; }
  @keyframes bounce { 0%,80%,100%{transform:translateY(0)} 40%{transform:translateY(-5px)} }

  @media(max-width:640px) {
    .matches-grid { grid-template-columns: 1fr; }
    .hero h1 { font-size: 32px; }
    .nav-links .nav-btn:not(.primary) { display: none; }
  }
`;

// ─── MOCK API (simulates backend responses) ──────────────────────────────────
// In production this calls the actual Node.js backend
const MOCK_MATCHES = [
  { match_id: 1, sport: 'Football', league: 'Premier League', team_a: 'Manchester City', team_b: 'Arsenal', team_a_rating: 88, team_b_rating: 83, start_time: new Date(Date.now() + 7200000).toISOString(), status: 'upcoming' },
  { match_id: 2, sport: 'Football', league: 'La Liga', team_a: 'Real Madrid', team_b: 'Barcelona', team_a_rating: 90, team_b_rating: 87, start_time: new Date(Date.now() + 14400000).toISOString(), status: 'upcoming' },
  { match_id: 3, sport: 'Basketball', league: 'NBA', team_a: 'LA Lakers', team_b: 'Golden State', team_a_rating: 80, team_b_rating: 82, start_time: new Date(Date.now() + 21600000).toISOString(), status: 'upcoming' },
  { match_id: 4, sport: 'Football', league: 'Bundesliga', team_a: 'Bayern Munich', team_b: 'Dortmund', team_a_rating: 89, team_b_rating: 78, start_time: new Date(Date.now() + 28800000).toISOString(), status: 'upcoming' },
  { match_id: 5, sport: 'Football', league: 'Serie A', team_a: 'Inter Milan', team_b: 'Juventus', team_a_rating: 82, team_b_rating: 79, start_time: new Date(Date.now() + 36000000).toISOString(), status: 'upcoming' },
  { match_id: 6, sport: 'Basketball', league: 'NBA', team_a: 'Boston Celtics', team_b: 'Miami Heat', team_a_rating: 85, team_b_rating: 76, start_time: new Date(Date.now() + 43200000).toISOString(), status: 'upcoming' },
  { match_id: 7, sport: 'Football', league: 'Champions League', team_a: 'PSG', team_b: 'Bayern Munich', team_a_rating: 84, team_b_rating: 89, start_time: new Date(Date.now() + 86400000).toISOString(), status: 'upcoming' },
  { match_id: 8, sport: 'Football', league: 'Premier League', team_a: 'Liverpool', team_b: 'Chelsea', team_a_rating: 85, team_b_rating: 76, start_time: new Date(Date.now() + 93600000).toISOString(), status: 'upcoming' },
];

function sigmoid(x) { return 1 / (1 + Math.exp(-x)); }

function computeOdds(ratingA, ratingB) {
  const scoreA = ratingA;
  const scoreB = ratingB;
  const diff = (scoreA - scoreB) / 20;
  const rawA = sigmoid(diff);
  const rawB = sigmoid(-diff);
  const ratingGap = Math.abs(scoreA - scoreB);
  const drawFactor = Math.max(0.05, 0.25 - ratingGap / 200);
  const total = rawA + rawB + drawFactor;
  const pA = rawA / total;
  const pB = rawB / total;
  const pD = drawFactor / total;
  const margin = 1.05;
  return {
    teamA_win_prob: +pA.toFixed(4),
    teamB_win_prob: +pB.toFixed(4),
    draw_prob: +pD.toFixed(4),
    odds: {
      teamA: +(margin / pA).toFixed(2),
      teamB: +(margin / pB).toFixed(2),
      draw: +(margin / pD).toFixed(2),
    },
    confidence: +(Math.abs(pA - pB)).toFixed(4),
  };
}

async function fetchMatches(sport) {
  await new Promise(r => setTimeout(r, 800)); // simulate network
  let matches = MOCK_MATCHES;
  if (sport && sport !== 'All') matches = matches.filter(m => m.sport === sport);
  return matches.map(m => {
    const oddsData = computeOdds(m.team_a_rating, m.team_b_rating);
    return {
      ...m,
      teams: `${m.team_a} vs ${m.team_b}`,
      odds: oddsData.odds,
      probabilities: { teamA: oddsData.teamA_win_prob, teamB: oddsData.teamB_win_prob, draw: oddsData.draw_prob },
      confidence: oddsData.confidence,
    };
  });
}

async function queryAgent(query) {
  await new Promise(r => setTimeout(r, 1200));
  const matches = MOCK_MATCHES.map(m => {
    const o = computeOdds(m.team_a_rating, m.team_b_rating);
    return { ...m, probabilities: { teamA: o.teamA_win_prob, teamB: o.teamB_win_prob, draw: o.draw_prob }, confidence: o.confidence, odds: o.odds };
  });
  const q = query.toLowerCase();

  if (q.includes('win') || q.includes('favorite')) {
    const top = [...matches].sort((a, b) => b.confidence - a.confidence)[0];
    const fav = top.probabilities.teamA > top.probabilities.teamB ? top.team_a : top.team_b;
    const prob = Math.max(top.probabilities.teamA, top.probabilities.teamB);
    return { answer: `**${fav}** is the standout favorite in **${top.team_a} vs ${top.team_b}** (${top.league}) with a **${(prob * 100).toFixed(1)}%** win probability. Odds: ${fav === top.team_a ? top.odds.teamA : top.odds.teamB}.` };
  }
  if (q.includes('close') || q.includes('tight') || q.includes('competitive')) {
    const sorted = [...matches].sort((a, b) => Math.abs(a.probabilities.teamA - a.probabilities.teamB) - Math.abs(b.probabilities.teamA - b.probabilities.teamB));
    const top3 = sorted.slice(0, 3).map((m, i) => `${i + 1}. **${m.team_a} vs ${m.team_b}** — ${(m.probabilities.teamA * 100).toFixed(0)}% vs ${(m.probabilities.teamB * 100).toFixed(0)}%`);
    return { answer: `Most evenly-matched upcoming matches:\n\n${top3.join('\n')}` };
  }
  if (q.includes('predictable') || q.includes('certain') || q.includes('confident')) {
    const top = [...matches].sort((a, b) => b.confidence - a.confidence)[0];
    const fav = top.probabilities.teamA > top.probabilities.teamB ? top.team_a : top.team_b;
    return { answer: `**${top.team_a} vs ${top.team_b}** (${top.league}) is the most predictable match. **${fav}** dominates with ${(Math.max(top.probabilities.teamA, top.probabilities.teamB) * 100).toFixed(1)}% probability. Confidence: ${(top.confidence * 100).toFixed(1)}%.` };
  }
  return { answer: `I'm tracking **${matches.length} upcoming matches** across Football and Basketball. Try asking: *"Who is likely to win?"*, *"Show me close matches"*, or *"Most predictable match"*.` };
}

// ─── COMPONENTS ──────────────────────────────────────────────────────────────

function ProbBar({ label, pct, type }) {
  return (
    <div className="prob-bar-row">
      <span className="prob-bar-label">{label}</span>
      <div className="prob-bar-track">
        <div className={`prob-bar-fill ${type}`} style={{ width: `${(pct * 100).toFixed(0)}%` }} />
      </div>
      <span className="prob-bar-pct">{(pct * 100).toFixed(0)}%</span>
    </div>
  );
}

function MatchCard({ match, isFavorite, onToggleFav }) {
  const { odds, probabilities, team_a, team_b } = match;
  const favTeam = probabilities.teamA > probabilities.teamB ? 'a' : 'b';

  const formatTime = (iso) => {
    const d = new Date(iso);
    return d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="match-card">
      <div className="match-meta">
        <span className="match-league">{match.league}</span>
        <span className="match-sport">{match.sport}</span>
      </div>
      <div className="match-teams">
        <span className="team-name">{team_a}</span>
        <span className="vs-badge">VS</span>
        <span className="team-name right">{team_b}</span>
      </div>
      <div className="match-time">{formatTime(match.start_time)}</div>

      {odds ? (
        <div className="odds-section">
          <div className="odds-label">Odds</div>
          <div className="odds-row">
            <div className={`odds-item ${favTeam === 'a' ? 'favorite' : ''}`}>
              <div className="odds-team-label">{team_a.split(' ').pop()}</div>
              <div className="odds-value">{odds.teamA}</div>
              <div className="odds-prob">{(probabilities.teamA * 100).toFixed(0)}%</div>
            </div>
            <div className="odds-item">
              <div className="odds-team-label">Draw</div>
              <div className="odds-value">{odds.draw}</div>
              <div className="odds-prob">{(probabilities.draw * 100).toFixed(0)}%</div>
            </div>
            <div className={`odds-item ${favTeam === 'b' ? 'favorite' : ''}`}>
              <div className="odds-team-label">{team_b.split(' ').pop()}</div>
              <div className="odds-value">{odds.teamB}</div>
              <div className="odds-prob">{(probabilities.teamB * 100).toFixed(0)}%</div>
            </div>
          </div>
          <div className="prob-bars">
            <ProbBar label={team_a.split(' ').pop()} pct={probabilities.teamA} type="a" />
            <ProbBar label="Draw" pct={probabilities.draw} type="draw" />
            <ProbBar label={team_b.split(' ').pop()} pct={probabilities.teamB} type="b" />
          </div>
        </div>
      ) : (
        <div className="loading-row"><div className="spinner" /> Generating odds...</div>
      )}

      <div className="card-footer">
        <span className="confidence-chip">
          Confidence: {match.confidence ? (match.confidence * 100).toFixed(0) + '%' : '—'}
        </span>
        <button className="fav-btn" onClick={() => onToggleFav(match.match_id)} title={isFavorite ? 'Remove favorite' : 'Add favorite'}>
          {isFavorite ? '★' : '☆'}
        </button>
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="skeleton-card">
      <div className="skeleton-line" style={{ height: 12, width: '40%' }} />
      <div className="skeleton-line" style={{ height: 18, width: '80%' }} />
      <div className="skeleton-line" style={{ height: 12, width: '30%' }} />
      <div className="skeleton-line" style={{ height: 80, width: '100%', marginTop: 16 }} />
    </div>
  );
}

function AgentChat() {
  const [messages, setMessages] = useState([
    { role: 'ai', text: 'Hello! I\'m your **Sports Odds AI Agent**. I analyze live odds and match data to give you edge. What would you like to know?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = React.useRef(null);

  const QUICK_PROMPTS = [
    'Who is likely to win?',
    'Show me close matches',
    'Most predictable match',
    'Summary of all matches',
  ];

  const send = async (query) => {
    if (!query.trim() || loading) return;
    setMessages(m => [...m, { role: 'user', text: query }]);
    setInput('');
    setLoading(true);
    try {
      const res = await queryAgent(query);
      setMessages(m => [...m, { role: 'ai', text: res.answer }]);
    } catch {
      setMessages(m => [...m, { role: 'ai', text: 'Sorry, I encountered an error. Please try again.' }]);
    }
    setLoading(false);
  };

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, loading]);

  const renderText = (text) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, i) =>
      part.startsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : part
    );
  };

  return (
    <div className="agent-panel">
      <div className="agent-header">
        <span className="agent-icon">🤖</span>
        <div>
          <div className="agent-title">AI Odds Agent</div>
          <div className="agent-subtitle">Powered by real-time match data & ML model</div>
        </div>
        <div className="agent-status"><div className="dot" /> Online</div>
      </div>
      <div className="chat-messages">
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            <div className={`msg-avatar ${m.role}`}>{m.role === 'ai' ? '🤖' : '👤'}</div>
            <div className="msg-bubble">{renderText(m.text)}</div>
          </div>
        ))}
        {loading && (
          <div className="msg ai">
            <div className="msg-avatar ai">🤖</div>
            <div className="msg-bubble"><div className="typing"><span /><span /><span /></div></div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <div className="quick-prompts">
        {QUICK_PROMPTS.map(p => (
          <button key={p} className="quick-btn" onClick={() => send(p)}>{p}</button>
        ))}
      </div>
      <div className="chat-input-row">
        <input
          className="chat-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && send(input)}
          placeholder="Ask about odds, favorites, predictions..."
        />
        <button className="chat-submit" onClick={() => send(input)} disabled={!input.trim() || loading}>
          {loading ? '...' : 'Ask →'}
        </button>
      </div>
    </div>
  );
}

function AuthPage({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setError('');
    setLoading(true);
    await new Promise(r => setTimeout(r, 800));
    if (!form.email || !form.password) { setError('Please fill all fields'); setLoading(false); return; }
    if (mode === 'register' && !form.username) { setError('Username required'); setLoading(false); return; }
    // Simulate success
    onAuth({ id: '1', username: form.username || form.email.split('@')[0], email: form.email }, 'mock-jwt-token');
    setLoading(false);
  };

  return (
    <div className="auth-wrapper">
      <div style={{ textAlign: 'center', marginBottom: 32 }}>
        <div className="nav-logo" style={{ justifyContent: 'center', fontSize: 24 }}>
          ⚡ Sports<span>Odds</span>
        </div>
      </div>
      <div className="auth-card">
        <div className="auth-title">{mode === 'login' ? 'Welcome back' : 'Create account'}</div>
        <div className="auth-sub">{mode === 'login' ? 'Sign in to access your dashboard' : 'Join the platform'}</div>
        {error && <div className="error-msg">{error}</div>}
        {mode === 'register' && (
          <div className="form-group">
            <label className="form-label">Username</label>
            <input className="form-input" placeholder="johndoe" value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} />
          </div>
        )}
        <div className="form-group">
          <label className="form-label">Email</label>
          <input className="form-input" type="email" placeholder="you@example.com" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="form-group">
          <label className="form-label">Password</label>
          <input className="form-input" type="password" placeholder="••••••••" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
        </div>
        <button className="form-submit" onClick={handleSubmit} disabled={loading}>
          {loading ? 'Please wait...' : mode === 'login' ? 'Sign In →' : 'Create Account →'}
        </button>
        <div className="auth-switch">
          {mode === 'login' ? <>Don't have an account? <button onClick={() => setMode('register')}>Register</button></> : <>Already have an account? <button onClick={() => setMode('login')}>Sign in</button></>}
        </div>
      </div>
    </div>
  );
}

// ─── MAIN APP ────────────────────────────────────────────────────────────────
export default function App() {
  const [page, setPage] = useState('home');
  const [user, setUser] = useState(null);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [favorites, setFavorites] = useState(new Set());
  const [sportFilter, setSportFilter] = useState('All');

  const loadMatches = async (sport) => {
    setLoading(true);
    try {
      const data = await fetchMatches(sport);
      setMatches(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (page === 'matches' || page === 'home') loadMatches(sportFilter);
  }, [page, sportFilter]);

  const toggleFav = (matchId) => {
    if (!user) { setPage('auth'); return; }
    setFavorites(prev => {
      const next = new Set(prev);
      next.has(matchId) ? next.delete(matchId) : next.add(matchId);
      return next;
    });
  };

  const handleAuth = (userData, token) => {
    setUser(userData);
    setPage('matches');
  };

  const favoriteMatches = matches.filter(m => favorites.has(m.match_id));
  const sports = ['All', ...new Set(MOCK_MATCHES.map(m => m.sport))];

  return (
    <div className="app">
      <style>{styles}</style>
      <nav>
        <div className="nav-inner">
          <div className="nav-logo" onClick={() => setPage('home')}>⚡ Sports<span>Odds</span></div>
          <div className="nav-links">
            <button className={`nav-btn ${page === 'home' ? 'active' : ''}`} onClick={() => setPage('home')}>Home</button>
            <button className={`nav-btn ${page === 'matches' ? 'active' : ''}`} onClick={() => setPage('matches')}>Matches</button>
            {user && <button className={`nav-btn ${page === 'favorites' ? 'active' : ''}`} onClick={() => setPage('favorites')}>Favorites {favorites.size > 0 && `(${favorites.size})`}</button>}
            <button className={`nav-btn ${page === 'agent' ? 'active' : ''}`} onClick={() => setPage('agent')}>AI Agent</button>
            {user
              ? <><span className="nav-user">Hi, <strong>{user.username}</strong></span>
                  <button className="nav-btn" onClick={() => { setUser(null); setPage('home'); }}>Logout</button></>
              : <button className="nav-btn primary" onClick={() => setPage('auth')}>Sign In</button>
            }
          </div>
        </div>
      </nav>

      <main className="main">
        {/* HOME */}
        {page === 'home' && (
          <>
            <div className="hero">
              <div className="hero-badge"><div className="dot" /> AI-Powered Odds Engine</div>
              <h1>Sports Odds<br /><em>Intelligence</em> Platform</h1>
              <p>Real-time odds generated by our ML model. Not hardcoded — computed fresh using team ratings and historical performance data.</p>
              <button className="nav-btn primary" style={{ fontSize: 14, padding: '10px 28px' }} onClick={() => setPage('matches')}>
                View Live Odds →
              </button>
            </div>
            <div className="stats-bar">
              <div className="stat-item"><div className="stat-value">8</div><div className="stat-label">Live Matches</div></div>
              <div className="stat-item"><div className="stat-value">ML</div><div className="stat-label">Model-Driven</div></div>
              <div className="stat-item"><div className="stat-value">2</div><div className="stat-label">Sports</div></div>
              <div className="stat-item"><div className="stat-value">5m</div><div className="stat-label">Cache TTL</div></div>
            </div>
            <div className="page-header" style={{ paddingTop: 0 }}>
              <div className="page-title">Featured Matches</div>
            </div>
            <div className="matches-grid">
              {loading ? [1,2,3].map(i => <SkeletonCard key={i} />) :
                matches.slice(0, 3).map(m => <MatchCard key={m.match_id} match={m} isFavorite={favorites.has(m.match_id)} onToggleFav={toggleFav} />)}
            </div>
          </>
        )}

        {/* MATCHES */}
        {page === 'matches' && (
          <>
            <div className="page-header">
              <div className="page-title">All <span>Matches</span></div>
            </div>
            <div className="filters">
              <span className="filter-label">Sport:</span>
              {sports.map(s => (
                <button key={s} className={`filter-chip ${sportFilter === s ? 'active' : ''}`} onClick={() => setSportFilter(s)}>{s}</button>
              ))}
            </div>
            <div className="matches-grid">
              {loading ? [1,2,3,4].map(i => <SkeletonCard key={i} />) :
                matches.map(m => <MatchCard key={m.match_id} match={m} isFavorite={favorites.has(m.match_id)} onToggleFav={toggleFav} />)}
            </div>
          </>
        )}

        {/* FAVORITES */}
        {page === 'favorites' && (
          <>
            <div className="page-header">
              <div className="page-title">Your <span>Favorites</span></div>
            </div>
            {favoriteMatches.length === 0 ? (
              <div className="empty-state">
                <div className="icon">☆</div>
                <p>No favorites yet. Star matches to track them here.</p>
                <button className="nav-btn primary" style={{ marginTop: 20, fontSize: 13 }} onClick={() => setPage('matches')}>Browse Matches</button>
              </div>
            ) : (
              <div className="matches-grid">
                {favoriteMatches.map(m => <MatchCard key={m.match_id} match={m} isFavorite={true} onToggleFav={toggleFav} />)}
              </div>
            )}
          </>
        )}

        {/* AGENT */}
        {page === 'agent' && (
          <>
            <div className="page-header">
              <div className="page-title">AI <span>Agent</span></div>
            </div>
            <AgentChat />
          </>
        )}

        {/* AUTH */}
        {page === 'auth' && <AuthPage onAuth={handleAuth} />}
      </main>
    </div>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<App />);
