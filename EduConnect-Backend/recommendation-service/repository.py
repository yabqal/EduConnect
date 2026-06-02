"""
repository.py — Data access layer (mirrors the Repository Pattern used
in the C# backend). All DB queries live here; the recommender stays
pure ML with no database knowledge.
"""
from __future__ import annotations

import logging
import pandas as pd

from database import get_session
from models import Course, Enrollment

logger = logging.getLogger(__name__)


class CourseRepository:
    @staticmethod
    def get_published() -> pd.DataFrame:
        """Return all published courses as a DataFrame."""
        with get_session() as session:
            rows = (
                session.query(Course)
                .filter(Course.CourseStatus == "Published")
                .all()
            )

        if not rows:
            logger.warning("No published courses found in database.")
            return pd.DataFrame()

        return pd.DataFrame([{
            "course_id":   str(r.CourseId),
            "title":       r.Title or "",
            "description": r.Description or "",
            "category":    r.Category or "",
            "price":       float(r.Price or 0),
            "mode":        r.Mode or "",
        } for r in rows])


class EnrollmentRepository:
    @staticmethod
    def get_active() -> pd.DataFrame:
        """Return all active enrollments as a DataFrame."""
        with get_session() as session:
            rows = (
                session.query(Enrollment)
                .filter(Enrollment.EnrollmentStatus == "Active")
                .all()
            )

        if not rows:
            return pd.DataFrame()

        return pd.DataFrame([{
            "learner_id": str(r.LearnerId),
            "course_id":  str(r.CourseId),
        } for r in rows])

    @staticmethod
    def get_by_learner(learner_id: str) -> list[str]:
        """Return the course IDs a specific learner is enrolled in."""
        with get_session() as session:
            rows = (
                session.query(Enrollment.CourseId)
                .filter(
                    Enrollment.LearnerId == learner_id,
                    Enrollment.EnrollmentStatus == "Active",
                )
                .all()
            )
        return [str(r.CourseId) for r in rows]
