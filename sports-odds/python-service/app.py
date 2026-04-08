from flask import Flask, request, jsonify
from flask_cors import CORS
import math
import hashlib
import time

app = Flask(__name__)
CORS(app)

def sigmoid(x):
    return 1 / (1 + math.exp(-x))

def generate_odds_model(team_a, team_b, rating_a, rating_b, team_a_wins=None, team_b_wins=None):
    """
    Rating-based probability model with optional win history weighting.
    Uses a logistic-style formula to map rating differences to win probabilities.
    """
    # Normalize ratings (assume 0-100 scale)
    rating_a = max(1, min(100, rating_a or 50))
    rating_b = max(1, min(100, rating_b or 50))

    # Incorporate past wins if available
    wins_a = team_a_wins or 10
    wins_b = team_b_wins or 10
    total_wins = wins_a + wins_b if (wins_a + wins_b) > 0 else 1
    win_ratio_a = wins_a / total_wins
    win_ratio_b = wins_b / total_wins

    # Composite score: 70% rating, 30% historical wins
    score_a = 0.70 * rating_a + 0.30 * win_ratio_a * 100
    score_b = 0.70 * rating_b + 0.30 * win_ratio_b * 100

    # Logistic transformation of score difference
    diff = (score_a - score_b) / 20.0  # scale factor
    raw_prob_a = sigmoid(diff)
    raw_prob_b = sigmoid(-diff)

    # Draw probability: higher when teams are closely matched
    rating_gap = abs(score_a - score_b)
    draw_factor = max(0.05, 0.25 - (rating_gap / 200.0))

    # Normalize so all three sum to 1
    total = raw_prob_a + raw_prob_b + draw_factor
    prob_a = raw_prob_a / total
    prob_b = raw_prob_b / total
    prob_draw = draw_factor / total

    # Convert probabilities to decimal odds (with small bookmaker margin ~5%)
    margin = 1.05
    odds_a = round((margin / prob_a), 2) if prob_a > 0 else 99.0
    odds_b = round((margin / prob_b), 2) if prob_b > 0 else 99.0
    odds_draw = round((margin / prob_draw), 2) if prob_draw > 0 else 99.0

    return {
        "teamA_win_prob": round(prob_a, 4),
        "teamB_win_prob": round(prob_b, 4),
        "draw_prob": round(prob_draw, 4),
        "odds": {
            "teamA": odds_a,
            "teamB": odds_b,
            "draw": odds_draw
        },
        "model_version": "v1.2-rating-logistic",
        "confidence": round(max(prob_a, prob_b) - min(prob_a, prob_b), 4)
    }


@app.route('/health', methods=['GET'])
def health():
    return jsonify({"status": "ok", "service": "odds-generator", "timestamp": time.time()})


@app.route('/generate-odds', methods=['POST'])
def generate_odds():
    data = request.get_json()
    if not data:
        return jsonify({"error": "No data provided"}), 400

    required = ['teamA', 'teamB']
    for field in required:
        if field not in data:
            return jsonify({"error": f"Missing field: {field}"}), 400

    team_a = data['teamA']
    team_b = data['teamB']
    rating_a = data.get('teamA_rating', 50)
    rating_b = data.get('teamB_rating', 50)
    wins_a = data.get('teamA_wins', None)
    wins_b = data.get('teamB_wins', None)

    result = generate_odds_model(team_a, team_b, rating_a, rating_b, wins_a, wins_b)
    result['teamA'] = team_a
    result['teamB'] = team_b

    return jsonify(result)


@app.route('/generate-odds/batch', methods=['POST'])
def generate_odds_batch():
    data = request.get_json()
    if not data or 'matches' not in data:
        return jsonify({"error": "Expected {matches: [...]}"}), 400

    results = []
    for match in data['matches']:
        team_a = match.get('teamA', 'Team A')
        team_b = match.get('teamB', 'Team B')
        rating_a = match.get('teamA_rating', 50)
        rating_b = match.get('teamB_rating', 50)
        wins_a = match.get('teamA_wins', None)
        wins_b = match.get('teamB_wins', None)
        match_id = match.get('match_id')

        result = generate_odds_model(team_a, team_b, rating_a, rating_b, wins_a, wins_b)
        result['match_id'] = match_id
        result['teamA'] = team_a
        result['teamB'] = team_b
        results.append(result)

    return jsonify({"results": results, "count": len(results)})


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=True)
