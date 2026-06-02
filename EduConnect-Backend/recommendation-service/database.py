"""
database.py — SQLAlchemy engine + session factory.
Uses scoped_session for thread-safe access and a proper
context-manager session helper.
"""
from contextlib import contextmanager
from typing import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, scoped_session, Session

from config import settings

engine = create_engine(
    settings.db.url,
    pool_pre_ping=True,       # drops stale connections before use
    pool_size=5,
    max_overflow=10,
    echo=False,
)

# scoped_session ensures one session per thread (safe in Flask)
_SessionFactory = sessionmaker(bind=engine, expire_on_commit=False)
ScopedSession   = scoped_session(_SessionFactory)


@contextmanager
def get_session() -> Generator[Session, None, None]:
    """Provide a transactional scope around a series of operations."""
    session: Session = ScopedSession()
    try:
        yield session
        session.commit()
    except Exception:
        session.rollback()
        raise
    finally:
        ScopedSession.remove()
