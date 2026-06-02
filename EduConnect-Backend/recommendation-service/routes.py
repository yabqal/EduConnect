"""
routes.py — Flask Blueprint for all recommendation endpoints.

Handles request validation and delegates all ML logic to recommender.py.
"""
from __future__ import annotations

import logging

from flask import Blueprint, jsonify, request

from config import settings
from recommender import get_recommendations, get_similar_courses
from database import engine

logger = logging.getLogger(__name__)

recommendation_bp = Blueprint("recommendation", __name__)


# ─────────────────────────────────────────────────────────────────────────────
# Health check
# ─────────────────────────────────────────────────────────────────────────────

@recommendation_bp.get("/health")
def health():
    """Liveness probe — also validates DB connectivity."""
    try:
        with engine.connect():
            db_status = "connected"
    except Exception as e:
        logger.error("DB health check failed: %s", e)
        db_status = f"error: {e}"

    return jsonify({
        "status":   "ok" if db_status == "connected" else "degraded",
        "service":  "EduConnect Recommendation Engine",
        "database": db_status,
    })


# ─────────────────────────────────────────────────────────────────────────────
# Personalised recommendations
# ─────────────────────────────────────────────────────────────────────────────

@recommendation_bp.get("/recommend/<learner_id>")
def recommend(learner_id: str):
    """
    GET /recommend/{learnerId}?top_n=5&alpha=0.6

    Returns a hybrid-ranked list of course recommendations.
    - alpha: weight for content-based score  (0.0–1.0, default 0.6)
    - top_n: maximum results to return       (1–50, default 5)
    """
    # ── Query-param validation ────────────────────────────────────────────
    try:
        top_n = int(request.args.get("top_n", settings.rec.default_top_n))
        alpha = float(request.args.get("alpha", settings.rec.default_alpha))
    except ValueError:
        return jsonify({"error": "top_n must be int, alpha must be float"}), 400

    if not (1 <= top_n <= 50):
        return jsonify({"error": "top_n must be between 1 and 50"}), 400
    if not (0.0 <= alpha <= 1.0):
        return jsonify({"error": "alpha must be between 0.0 and 1.0"}), 400

    logger.info("Recommendation request: learner=%s top_n=%d alpha=%.2f", learner_id, top_n, alpha)

    results = get_recommendations(learner_id=learner_id, top_n=top_n, alpha=alpha)

    return jsonify({
        "learnerId":       learner_id,
        "count":           len(results),
        "alpha":           alpha,
        "recommendations": results,
    })


# ─────────────────────────────────────────────────────────────────────────────
# Similar courses
# ─────────────────────────────────────────────────────────────────────────────

@recommendation_bp.get("/similar/<course_id>")
def similar(course_id: str):
    """
    GET /similar/{courseId}?top_n=5

    Returns courses most similar to the given course (content-based).
    Used for 'You might also like...' on course detail pages.
    """
    try:
        top_n = int(request.args.get("top_n", 5))
    except ValueError:
        return jsonify({"error": "top_n must be an integer"}), 400

    if not (1 <= top_n <= 50):
        return jsonify({"error": "top_n must be between 1 and 50"}), 400

    results = get_similar_courses(course_id=course_id, top_n=top_n)

    return jsonify({
        "courseId": course_id,
        "count":    len(results),
        "similar":  results,
    })
