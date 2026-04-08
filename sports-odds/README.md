# ⚡ Sports Odds Intelligence Platform

> An end-to-end full-stack + AI platform that generates sports betting odds dynamically using a Python ML model, served through a Node.js API, and displayed in a React frontend with an AI Agent chat interface.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        React Frontend                        │
│   Matches Page │ AI Agent Chat │ Favorites │ Auth            │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP (REST API)
┌────────────────────────▼────────────────────────────────────┐
│                   Node.js / Express Backend                  │
│   Auth (JWT) │ Matches API │ Favorites │ Agent Router        │
│                     In-memory Cache (node-cache)             │
└──────────┬──────────────────────────────┬───────────────────┘
           │ PostgreSQL                   │ HTTP (internal)
┌──────────▼──────────┐     ┌────────────▼────────────────────┐
│  PostgreSQL DB       │     │    Python Flask AI Service      │
│  users              │     │  POST /generate-odds             │
│  matches            │     │  POST /generate-odds/batch       │
│  odds_cache         │     │  Logistic regression model       │
│  favorites          │     │  Rating-based probabilities      │
└─────────────────────┘     └─────────────────────────────────┘
```

---

## Quick Start

### Option A: Docker (Recommended)

```bash
git clone <repo>
cd sports-odds
docker-compose up --build
```

Services start at:
- Frontend → http://localhost:3000
- Node.js API → http://localhost:3001
- Python Service → http://localhost:5001
- PostgreSQL → localhost:5432

---

### Option B: Manual Setup

#### 1. PostgreSQL
```bash
createdb sports_odds
```

#### 2. Python Service
```bash
cd python-service
pip install -r requirements.txt
python app.py
# Runs on port 5001
```

#### 3. Node.js Backend
```bash
cd backend
cp .env.example .env   # Edit DB credentials
npm install
node server.js
# Runs on port 3001
```

#### 4. React Frontend
```bash
cd frontend
npm install
npm start
# Runs on port 3000
```

---

## API Reference

### Auth

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register a new user |
| POST | `/api/auth/login` | Login, receive JWT |
| GET | `/api/auth/me` | Get current user (JWT required) |

**Register/Login body:**
```json
{ "email": "user@example.com", "password": "secret", "username": "johndoe" }
```

**JWT usage:**
```
Authorization: Bearer <token>
```

---

### Matches

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/matches` | List all matches with AI odds |
| GET | `/api/matches?sport=Football` | Filter by sport |
| GET | `/api/matches/:id` | Single match + odds |
| POST | `/api/matches` | Create match (JWT) |

**GET /api/matches response:**
```json
{
  "matches": [
    {
      "match_id": 1,
      "teams": "Manchester City vs Arsenal",
      "league": "Premier League",
      "sport": "Football",
      "start_time": "2025-01-15T19:30:00Z",
      "odds": { "teamA": 1.82, "teamB": 3.33, "draw": 6.66 },
      "probabilities": { "teamA": 0.55, "teamB": 0.30, "draw": 0.15 },
      "confidence": 0.25
    }
  ]
}
```

---

### Favorites

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/favorites` | ✅ | List favorites with odds |
| POST | `/api/favorites/:matchId` | ✅ | Add to favorites |
| DELETE | `/api/favorites/:matchId` | ✅ | Remove favorite |

---

### AI Agent

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/agent/query` | Query the AI agent |

**Request:**
```json
{ "query": "Who is likely to win?" }
```

**Response:**
```json
{
  "answer": "Manchester City is the standout favorite with a 55.3% win probability...",
  "highlighted_match": { ... },
  "tool_used": "find_highest_confidence"
}
```

**Example queries:**
- `"Who is likely to win?"`
- `"Show me close matches"`
- `"Most predictable match"`
- `"Find matches for Real Madrid"`
- `"Summary of all matches"`

---

### Python AI Service

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Health check |
| POST | `/generate-odds` | Generate odds for one match |
| POST | `/generate-odds/batch` | Batch odds generation |

**POST /generate-odds:**
```json
{
  "teamA": "Manchester City",
  "teamB": "Arsenal",
  "teamA_rating": 88,
  "teamB_rating": 83,
  "teamA_wins": 24,
  "teamB_wins": 19
}
```

**Response:**
```json
{
  "teamA_win_prob": 0.5534,
  "teamB_win_prob": 0.3012,
  "draw_prob": 0.1454,
  "odds": { "teamA": 1.90, "teamB": 3.49, "draw": 7.22 },
  "confidence": 0.2522,
  "model_version": "v1.2-rating-logistic"
}
```

---

## ML Model Details

The Python service uses a **logistic regression-inspired formula**:

```python
# Composite score: 70% rating + 30% win history
score_a = 0.70 * rating_a + 0.30 * win_ratio_a * 100

# Logistic transformation of score difference
diff = (score_a - score_b) / 20.0
raw_prob_a = sigmoid(diff)

# Draw probability: higher when teams are closely matched
draw_factor = max(0.05, 0.25 - abs(score_a - score_b) / 200.0)

# Normalize to sum to 1
# Convert probabilities to decimal odds with 5% bookmaker margin
odds_a = (1.05 / prob_a)
```

**Key properties:**
- Higher-rated team always gets higher win probability
- Draw probability decreases as rating gap grows
- 5% bookmaker margin baked into odds
- Incorporates historical win data (30% weight)
- No randomness — same inputs always produce same odds

---

## Caching Strategy

Odds are cached at two levels:

1. **In-memory (node-cache)** — 5-minute TTL, fastest
2. **PostgreSQL (odds_cache table)** — persisted, survives restarts

On GET /matches, Node.js:
1. Checks in-memory cache per match
2. Sends uncached matches to Python in a **single batch request**
3. Stores results in both caches
4. Returns enriched matches

---

## Project Structure

```
sports-odds/
├── docker-compose.yml
├── python-service/
│   ├── app.py              # Flask AI odds service
│   ├── requirements.txt
│   └── Dockerfile
├── backend/
│   ├── server.js           # Express entry point
│   ├── models/db.js        # PostgreSQL pool + schema init
│   ├── middleware/auth.js  # JWT middleware
│   ├── routes/
│   │   ├── auth.js         # Register/Login/Me
│   │   ├── matches.js      # Matches + odds enrichment
│   │   ├── favorites.js    # User favorites
│   │   └── agent.js        # AI Agent with tool-calling
│   ├── services/
│   │   └── oddsService.js  # Cache + Python integration
│   ├── .env.example
│   └── Dockerfile
└── frontend/
    ├── public/index.html
    ├── src/
    │   ├── App.js          # Full React SPA
    │   ├── api.js          # Axios API layer
    │   └── context/AuthContext.js
    ├── Dockerfile
    └── nginx.conf
```

---

## Features Checklist

- ✅ JWT Authentication (Register/Login/Protected routes)
- ✅ Matches stored in PostgreSQL without hardcoded odds
- ✅ Python Flask AI service generating odds via logistic model
- ✅ Batch API calls to Python (single request for all matches)
- ✅ Two-level caching: in-memory + DB persistence
- ✅ Node.js enriches match responses with AI odds
- ✅ React frontend with match cards, probability bars, live feel
- ✅ AI Agent with tool-calling approach (5 tools)
- ✅ Favorites feature with odds included
- ✅ Sport filtering
- ✅ Loading states / skeleton cards
- ✅ Docker Compose full-stack setup
- ✅ Clean architecture: Data → Model → API → UI

---

## Environment Variables

```env
# backend/.env
PORT=3001
DB_HOST=localhost
DB_PORT=5432
DB_NAME=sports_odds
DB_USER=postgres
DB_PASSWORD=postgres
JWT_SECRET=your-super-secret-key
PYTHON_SERVICE_URL=http://localhost:5001
FRONTEND_URL=http://localhost:3000
```
