"""
app.py — EduConnect Recommendation Microservice

Entry point. Registers blueprints, configures structured logging,
and wires up global error handlers.
"""
import logging
import os
import sys

from flask import Flask, jsonify

from config import settings
from routes import recommendation_bp

# ─────────────────────────────────────────────────────────────────────────────
# Logging configuration
# ─────────────────────────────────────────────────────────────────────────────
logging.basicConfig(
    stream=sys.stdout,
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    datefmt="%Y-%m-%dT%H:%M:%S",
)
logger = logging.getLogger(__name__)


def create_app() -> Flask:
    app = Flask(__name__)

    # Register route blueprint
    app.register_blueprint(recommendation_bp, url_prefix="/")

    # ── Global error handlers ──────────────────────────────────────────────
    @app.errorhandler(404)
    def not_found(_):
        return jsonify({"error": "Resource not found"}), 404

    @app.errorhandler(405)
    def method_not_allowed(_):
        return jsonify({"error": "Method not allowed"}), 405

    @app.errorhandler(500)
    def internal_error(e):
        logger.exception("Unhandled exception")
        return jsonify({"error": "Internal server error", "detail": str(e)}), 500

    return app


if __name__ == "__main__":
    app = create_app()
    logger.info("EduConnect Recommendation Service starting on port %d", settings.port)
    app.run(host="0.0.0.0", port=settings.port, debug=settings.debug)
