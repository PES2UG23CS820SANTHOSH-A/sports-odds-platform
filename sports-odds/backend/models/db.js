const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'sports_odds',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
});

const initDB = async () => {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        username VARCHAR(50) UNIQUE NOT NULL,
        email VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS matches (
        id SERIAL PRIMARY KEY,
        sport VARCHAR(50) NOT NULL,
        league VARCHAR(100) NOT NULL,
        team_a VARCHAR(100) NOT NULL,
        team_b VARCHAR(100) NOT NULL,
        team_a_rating INT DEFAULT 50,
        team_b_rating INT DEFAULT 50,
        team_a_wins INT DEFAULT 10,
        team_b_wins INT DEFAULT 10,
        start_time TIMESTAMP NOT NULL,
        status VARCHAR(20) DEFAULT 'upcoming',
        created_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS odds_cache (
        match_id INT PRIMARY KEY REFERENCES matches(id) ON DELETE CASCADE,
        team_a_prob FLOAT,
        team_b_prob FLOAT,
        draw_prob FLOAT,
        odds_team_a FLOAT,
        odds_team_b FLOAT,
        odds_draw FLOAT,
        confidence FLOAT,
        generated_at TIMESTAMP DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS favorites (
        id SERIAL PRIMARY KEY,
        user_id UUID REFERENCES users(id) ON DELETE CASCADE,
        match_id INT REFERENCES matches(id) ON DELETE CASCADE,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(user_id, match_id)
      );
    `);
    console.log('✅ Database initialized');

    // Seed sample matches
    const existing = await client.query('SELECT COUNT(*) FROM matches');
    if (parseInt(existing.rows[0].count) === 0) {
      await client.query(`
        INSERT INTO matches (sport, league, team_a, team_b, team_a_rating, team_b_rating, team_a_wins, team_b_wins, start_time) VALUES
        ('Football', 'Premier League', 'Manchester City', 'Arsenal', 88, 83, 24, 19, NOW() + INTERVAL '2 hours'),
        ('Football', 'La Liga', 'Real Madrid', 'Barcelona', 90, 87, 26, 22, NOW() + INTERVAL '4 hours'),
        ('Basketball', 'NBA', 'Los Angeles Lakers', 'Golden State Warriors', 80, 82, 35, 38, NOW() + INTERVAL '6 hours'),
        ('Football', 'Bundesliga', 'Bayern Munich', 'Borussia Dortmund', 89, 78, 28, 18, NOW() + INTERVAL '8 hours'),
        ('Football', 'Serie A', 'Inter Milan', 'Juventus', 82, 79, 20, 17, NOW() + INTERVAL '10 hours'),
        ('Basketball', 'NBA', 'Boston Celtics', 'Miami Heat', 85, 76, 42, 31, NOW() + INTERVAL '12 hours'),
        ('Football', 'Champions League', 'PSG', 'Bayern Munich', 84, 89, 18, 28, NOW() + INTERVAL '24 hours'),
        ('Football', 'Premier League', 'Liverpool', 'Chelsea', 85, 76, 22, 16, NOW() + INTERVAL '26 hours')
        ON CONFLICT DO NOTHING;
      `);
      console.log('✅ Sample matches seeded');
    }
  } finally {
    client.release();
  }
};

module.exports = { pool, initDB };
