"""
cache.py — In-memory TTL cache for precomputed ML artefacts.

Recomputing TF-IDF and CF matrices on every request is expensive.
This module keeps them alive for `ttl` seconds and refreshes lazily.
"""
from __future__ import annotations

import logging
import time
from dataclasses import dataclass, field
from threading import Lock
from typing import Any

logger = logging.getLogger(__name__)


@dataclass
class _CacheEntry:
    value:      Any
    expires_at: float


class TTLCache:
    """Thread-safe key/value store with per-entry TTL."""

    def __init__(self, ttl_seconds: int = 300) -> None:
        self._ttl  = ttl_seconds
        self._store: dict[str, _CacheEntry] = {}
        self._lock  = Lock()

    def get(self, key: str) -> Any | None:
        with self._lock:
            entry = self._store.get(key)
            if entry is None:
                return None
            if time.monotonic() > entry.expires_at:
                del self._store[key]
                logger.debug("Cache miss (expired): %s", key)
                return None
            logger.debug("Cache hit: %s", key)
            return entry.value

    def set(self, key: str, value: Any) -> None:
        with self._lock:
            self._store[key] = _CacheEntry(
                value=value,
                expires_at=time.monotonic() + self._ttl,
            )
            logger.debug("Cache set: %s (TTL=%ds)", key, self._ttl)

    def invalidate(self, key: str) -> None:
        with self._lock:
            self._store.pop(key, None)

    def clear(self) -> None:
        with self._lock:
            self._store.clear()
