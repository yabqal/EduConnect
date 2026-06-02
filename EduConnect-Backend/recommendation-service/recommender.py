"""
recommender.py — Hybrid Recommendation Engine

Architecture:
    Level 1  Content-Based Filtering  (TF-IDF cosine similarity)
    Level 2  Item-Item Collaborative  Filtering (implicit enrollment matrix)
    Level 3  Hybrid Ranking           FinalScore = α·CBF + (1−α)·CF

ML artefacts (TF-IDF matrix, item-similarity matrix) are precomputed
once per cache window and reused across requests for efficiency.
"""
from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import Optional

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

from cache import TTLCache
from config import settings
from repository import CourseRepository, EnrollmentRepository

logger = logging.getLogger(__name__)

# Shared cache — all artefacts expire together after TTL
_cache = TTLCache(ttl_seconds=settings.rec.cache_ttl_seconds)

_COURSES_KEY   = "courses_df"
_ENROLLMENTS_KEY = "enrollments_df"
_TFIDF_KEY     = "tfidf_artefact"   # (vectorizer, matrix, course_ids)
_ITEM_SIM_KEY  = "item_sim_df"


# ─────────────────────────────────────────────────────────────────────────────
# Internal data types
# ─────────────────────────────────────────────────────────────────────────────

@dataclass
class RecommendedCourse:
    course_id:    str
    title:        str
    description:  str
    category:     str
    price:        float
    mode:         str
    hybrid_score: float
    cbf_score:    float
    cf_score:     float
    reason:       str

    def to_dict(self) -> dict:
        return {
            "courseId":    self.course_id,
            "title":       self.title,
            "description": self.description,
            "category":    self.category,
            "price":       self.price,
            "mode":        self.mode,
            "hybridScore": round(self.hybrid_score, 4),
            "cbfScore":    round(self.cbf_score, 4),
            "cfScore":     round(self.cf_score, 4),
            "reason":      self.reason,
        }


# ─────────────────────────────────────────────────────────────────────────────
# Data loading (cached)
# ─────────────────────────────────────────────────────────────────────────────

def _get_courses() -> pd.DataFrame:
    df = _cache.get(_COURSES_KEY)
    if df is None:
        df = CourseRepository.get_published()
        _cache.set(_COURSES_KEY, df)
    return df


def _get_enrollments() -> pd.DataFrame:
    df = _cache.get(_ENROLLMENTS_KEY)
    if df is None:
        df = EnrollmentRepository.get_active()
        _cache.set(_ENROLLMENTS_KEY, df)
    return df


# ─────────────────────────────────────────────────────────────────────────────
# Level 1 — Content-Based Filtering
# ─────────────────────────────────────────────────────────────────────────────

def _get_tfidf_artefact(courses_df: pd.DataFrame) -> tuple:
    """Return (vectorizer, tfidf_matrix, course_id_list) — cached."""
    artefact = _cache.get(_TFIDF_KEY)
    if artefact is not None:
        return artefact

    corpus = (
        courses_df["title"] + " " +
        courses_df["description"] + " " +
        courses_df["category"]
    ).fillna("")

    vectorizer = TfidfVectorizer(
        stop_words="english",
        max_features=settings.rec.tfidf_max_features,
        ngram_range=(1, 2),    # unigrams + bigrams for richer representation
        sublinear_tf=True,     # log-normalise term frequencies
    )
    matrix    = vectorizer.fit_transform(corpus)
    course_ids = courses_df["course_id"].tolist()

    artefact = (vectorizer, matrix, course_ids)
    _cache.set(_TFIDF_KEY, artefact)
    logger.info("TF-IDF matrix built: %d courses × %d features", *matrix.shape)
    return artefact


def _cbf_scores(courses_df: pd.DataFrame, enrolled_ids: list[str]) -> dict[str, float]:
    """
    Learner profile = mean TF-IDF vector of enrolled courses.
    Returns cosine similarity of that profile against every course.
    """
    _, matrix, course_ids = _get_tfidf_artefact(courses_df)

    enrolled_indices = [i for i, cid in enumerate(course_ids) if cid in set(enrolled_ids)]
    if not enrolled_indices:
        return {}

    profile     = np.asarray(matrix[enrolled_indices].mean(axis=0))
    similarities = cosine_similarity(profile, matrix).flatten()
    return dict(zip(course_ids, similarities.tolist()))


# ─────────────────────────────────────────────────────────────────────────────
# Level 2 — Item-Item Collaborative Filtering
# ─────────────────────────────────────────────────────────────────────────────

def _get_item_sim(enrollments_df: pd.DataFrame) -> Optional[pd.DataFrame]:
    """
    Precomputed item-item cosine similarity matrix (cached).
    Rows & columns are course IDs.
    """
    sim = _cache.get(_ITEM_SIM_KEY)
    if sim is not None:
        return sim

    if enrollments_df.empty:
        return None

    pivot = enrollments_df.pivot_table(
        index="learner_id", columns="course_id",
        aggfunc=lambda x: 1, fill_value=0,
    )

    if pivot.empty or pivot.shape[1] < 2:
        return None

    sim_matrix = cosine_similarity(pivot.T)
    sim = pd.DataFrame(sim_matrix, index=pivot.columns, columns=pivot.columns)
    _cache.set(_ITEM_SIM_KEY, sim)
    logger.info("Item-item similarity matrix built: %d×%d", *sim.shape)
    return sim


def _cf_scores(
    enrollments_df: pd.DataFrame,
    enrolled_ids: list[str],
    all_course_ids: list[str],
) -> dict[str, float]:
    """
    For each candidate course, sum its similarity to all enrolled courses.
    Normalise to [0, 1] before returning.
    """
    sim = _get_item_sim(enrollments_df)
    if sim is None:
        return {}

    enrolled_set = set(enrolled_ids)
    raw: dict[str, float] = {}

    for cid in all_course_ids:
        if cid not in sim.columns:
            raw[cid] = 0.0
            continue
        score = sum(
            sim.loc[eid, cid]
            for eid in enrolled_set
            if eid in sim.index
        )
        raw[cid] = score

    max_val = max(raw.values(), default=1.0) or 1.0
    return {k: v / max_val for k, v in raw.items()}


# ─────────────────────────────────────────────────────────────────────────────
# Level 3 — Hybrid Recommender
# ─────────────────────────────────────────────────────────────────────────────

def get_recommendations(
    learner_id: str,
    top_n: int    = settings.rec.default_top_n,
    alpha: float  = settings.rec.default_alpha,
) -> list[dict]:
    """
    Main entry point.
    FinalScore = α × CBF_score + (1−α) × CF_score

    Cold-start (no enrollments): returns most-enrolled courses.
    """
    courses_df     = _get_courses()
    enrollments_df = _get_enrollments()

    if courses_df.empty:
        logger.warning("No courses available for recommendations.")
        return []

    enrolled_ids = EnrollmentRepository.get_by_learner(learner_id)
    all_ids      = courses_df["course_id"].tolist()

    # ── Cold start ────────────────────────────────────────────────────────────
    if not enrolled_ids:
        logger.info("Cold start for learner %s — returning popular courses.", learner_id)
        return _popular_courses(courses_df, enrollments_df, top_n)

    # ── Score computation ──────────────────────────────────────────────────────
    cbf = _cbf_scores(courses_df, enrolled_ids)
    cf  = _cf_scores(enrollments_df, enrolled_ids, all_ids)

    enrolled_set  = set(enrolled_ids)
    enrolled_cats = set(
        courses_df[courses_df["course_id"].isin(enrolled_ids)]["category"].tolist()
    )

    scored: list[RecommendedCourse] = []

    for _, row in courses_df.iterrows():
        cid = row["course_id"]
        if cid in enrolled_set:
            continue

        cbf_score    = cbf.get(cid, 0.0)
        cf_score     = cf.get(cid, 0.0)
        hybrid_score = alpha * cbf_score + (1.0 - alpha) * cf_score

        scored.append(RecommendedCourse(
            course_id=cid,
            title=row["title"],
            description=row["description"],
            category=row["category"],
            price=row["price"],
            mode=row["mode"],
            hybrid_score=hybrid_score,
            cbf_score=cbf_score,
            cf_score=cf_score,
            reason=_build_reason(row["category"], cbf_score, cf_score, enrolled_cats),
        ))

    scored.sort(key=lambda x: x.hybrid_score, reverse=True)
    results = scored[:top_n]

    logger.info(
        "Recommendations for learner %s: %d results (top hybrid=%.4f)",
        learner_id, len(results), results[0].hybrid_score if results else 0,
    )
    return [r.to_dict() for r in results]


def get_similar_courses(course_id: str, top_n: int = 5) -> list[dict]:
    """Content-based 'You might also like...' for a given course."""
    courses_df = _get_courses()
    all_ids    = courses_df["course_id"].tolist()

    if course_id not in all_ids:
        return []

    _, matrix, course_ids = _get_tfidf_artefact(courses_df)
    idx   = course_ids.index(course_id)
    sims  = cosine_similarity(matrix[idx], matrix).flatten()
    sims[idx] = -1.0

    top_indices = sims.argsort()[::-1][:top_n]
    results = []

    for i in top_indices:
        row = courses_df.iloc[i]
        results.append({
            "courseId":        row["course_id"],
            "title":           row["title"],
            "category":        row["category"],
            "price":           row["price"],
            "mode":            row["mode"],
            "similarityScore": round(float(sims[i]), 4),
            "reason":          "Similar to the course you're viewing",
        })

    return results


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def _popular_courses(
    courses_df: pd.DataFrame,
    enrollments_df: pd.DataFrame,
    top_n: int,
) -> list[dict]:
    if enrollments_df.empty:
        subset = courses_df.head(top_n)
    else:
        counts = (
            enrollments_df.groupby("course_id")
            .size()
            .reset_index(name="count")
            .sort_values("count", ascending=False)
        )
        top_ids = set(counts["course_id"].tolist()[:top_n])
        subset  = courses_df[courses_df["course_id"].isin(top_ids)]

    return [
        RecommendedCourse(
            course_id=row["course_id"], title=row["title"],
            description=row["description"], category=row["category"],
            price=row["price"], mode=row["mode"],
            hybrid_score=0.0, cbf_score=0.0, cf_score=0.0,
            reason="Popular on EduConnect",
        ).to_dict()
        for _, row in subset.iterrows()
    ]


def _build_reason(
    category: str, cbf: float, cf: float, enrolled_cats: set[str]
) -> str:
    if cbf >= 0.3 and category in enrolled_cats:
        return f"Based on your interest in {category}"
    if cf >= 0.3:
        return "Learners similar to you also enrolled in this"
    return "Recommended for you"
