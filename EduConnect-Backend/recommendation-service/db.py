# db.py is kept for backward compatibility only.
# All database logic now lives in database.py (engine/session)
# and models.py (declarative ORM models).
from database import get_session, engine, ScopedSession

__all__ = ["get_session", "engine", "ScopedSession"]
