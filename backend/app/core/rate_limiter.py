from __future__ import annotations

from collections import defaultdict, deque
from threading import Lock
import time

from app.core.exceptions import TooManyRequestsError


class SlidingWindowRateLimiter:
    """Thread-safe in-memory sliding window rate limiter for auth endpoints."""

    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check(self, key: str, max_attempts: int, window_seconds: int) -> None:
        now = time.monotonic()
        cutoff = now - window_seconds

        with self._lock:
            bucket = self._hits[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= max_attempts:
                raise TooManyRequestsError(
                    "Too many attempts detected. Please wait a moment and try again."
                )

            bucket.append(now)

    def clear(self) -> None:
        """Reset all rate-limit counters (used by automated test isolation)."""
        with self._lock:
            self._hits.clear()


rate_limiter = SlidingWindowRateLimiter()
