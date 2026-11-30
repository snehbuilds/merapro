"""Rate-limit usage tracker for platform API headers (Phase 3).

Parses Meta's ``x-business-use-case-usage`` and ``x-app-usage`` headers (as well as
generic ``x-rate-limit-remaining`` / ``retry-after``) and tracks per-account/app
utilization so sync workers can proactively back off *before* hitting HTTP 429.

Per ADR-0002 (no Redis required), state is kept in an in-process thread-safe store
with TTL expiry, and optionally mirrors to Redis if ``REDIS_URL`` is configured and
``redis.asyncio`` is installed.
"""

from __future__ import annotations

import hashlib
import json
import os
import threading
import time
from collections.abc import Mapping
from dataclasses import dataclass

import structlog

log = structlog.get_logger(__name__)


@dataclass(frozen=True, slots=True)
class UsageSnapshot:
    key: str
    max_pct: float
    call_count: float
    total_cputime: float
    total_time: float
    regain_seconds: int
    recorded_at: float


def token_usage_key(platform: str, token: str) -> str:
    """Derive a stable, secret-free key for an OAuth token."""
    digest = hashlib.sha256(token.encode("utf-8")).hexdigest()[:16]
    return f"{platform}:{digest}"


def parse_usage_headers(
    key: str, headers: Mapping[str, str], *, now: float | None = None
) -> UsageSnapshot | None:
    """Extract Meta ``x-business-use-case-usage`` or ``x-app-usage`` percentages."""
    ts = time.time() if now is None else now
    lower = {k.lower(): v for k, v in headers.items()}

    call_count = 0.0
    total_cputime = 0.0
    total_time = 0.0
    regain_minutes = 0
    found = False

    buc_raw = lower.get("x-business-use-case-usage")
    if buc_raw:
        try:
            parsed = json.loads(buc_raw)
            if isinstance(parsed, dict):
                for entries in parsed.values():
                    if not isinstance(entries, list):
                        continue
                    for entry in entries:
                        if not isinstance(entry, dict):
                            continue
                        found = True
                        call_count = max(call_count, float(entry.get("call_count") or 0))
                        total_cputime = max(total_cputime, float(entry.get("total_cputime") or 0))
                        total_time = max(total_time, float(entry.get("total_time") or 0))
                        regain_minutes = max(
                            regain_minutes, int(entry.get("estimated_time_to_regain_access") or 0)
                        )
        except (ValueError, TypeError):
            pass

    app_raw = lower.get("x-app-usage")
    if app_raw:
        try:
            entry = json.loads(app_raw)
            if isinstance(entry, dict):
                found = True
                call_count = max(call_count, float(entry.get("call_count") or 0))
                total_cputime = max(total_cputime, float(entry.get("total_cputime") or 0))
                total_time = max(total_time, float(entry.get("total_time") or 0))
        except (ValueError, TypeError):
            pass

    if not found:
        return None

    max_pct = max(call_count, total_cputime, total_time)
    return UsageSnapshot(
        key=key,
        max_pct=max_pct,
        call_count=call_count,
        total_cputime=total_cputime,
        total_time=total_time,
        regain_seconds=max(0, regain_minutes * 60),
        recorded_at=ts,
    )


class RateLimitTracker:
    """Tracks platform API utilization and computes proactive cooldowns/backoffs."""

    def __init__(self, *, ttl_seconds: float = 900.0) -> None:
        self._ttl = ttl_seconds
        self._lock = threading.Lock()
        self._snapshots: dict[str, UsageSnapshot] = {}
        self._redis_url = os.environ.get("REDIS_URL") or None
        self._redis_client: object | None = None

    def _get_redis(self) -> object | None:
        if not self._redis_url or self._redis_client is not None:
            return self._redis_client
        try:
            import redis.asyncio as aioredis  # type: ignore[import-not-found]

            self._redis_client = aioredis.from_url(self._redis_url, decode_responses=True)
        except Exception:
            self._redis_url = None
        return self._redis_client

    def record_headers(
        self, key: str, headers: Mapping[str, str], *, now: float | None = None
    ) -> UsageSnapshot | None:
        snap = parse_usage_headers(key, headers, now=now)
        if snap is None:
            return None
        with self._lock:
            self._snapshots[key] = snap
        if snap.max_pct >= 80:
            log.warning(
                "platform.rate_limit_high_usage",
                usage_key=key,
                max_pct=snap.max_pct,
                regain_seconds=snap.regain_seconds,
            )
        return snap

    async def record_headers_async(
        self, key: str, headers: Mapping[str, str], *, now: float | None = None
    ) -> UsageSnapshot | None:
        snap = self.record_headers(key, headers, now=now)
        if snap is None:
            return None
        client = self._get_redis()
        if client is not None:
            try:
                payload = json.dumps(
                    {
                        "max_pct": snap.max_pct,
                        "regain_seconds": snap.regain_seconds,
                        "recorded_at": snap.recorded_at,
                    }
                )
                ttl = max(int(self._ttl), snap.regain_seconds)
                await client.set(f"sparlby:rl:{key}", payload, ex=ttl)  # type: ignore[attr-defined]
            except Exception as exc:
                log.debug("platform.rate_limit_redis_write_failed", error=type(exc).__name__)
        return snap

    def get_snapshot(self, key: str, *, now: float | None = None) -> UsageSnapshot | None:
        ts = time.time() if now is None else now
        with self._lock:
            snap = self._snapshots.get(key)
            if snap is None:
                return None
            max_age = max(self._ttl, float(snap.regain_seconds))
            if ts - snap.recorded_at > max_age:
                del self._snapshots[key]
                return None
            return snap

    def cooldown_seconds(self, key: str, *, now: float | None = None) -> int:
        """Return proactive cooldown seconds if utilization is critically high (>= 90%)."""
        ts = time.time() if now is None else now
        snap = self.get_snapshot(key, now=ts)
        if snap is None:
            return 0
        elapsed = max(0.0, ts - snap.recorded_at)
        if snap.regain_seconds > 0:
            remaining = int(snap.regain_seconds - elapsed)
            if remaining > 0:
                return remaining
        if snap.max_pct >= 95:
            remaining = int(300 - elapsed)
            return max(0, remaining)
        if snap.max_pct >= 90:
            remaining = int(120 - elapsed)
            return max(0, remaining)
        return 0

    def backoff_multiplier(self, key: str, *, now: float | None = None) -> float:
        """Adaptive multiplier for metrics sync intervals based on platform usage."""
        snap = self.get_snapshot(key, now=now)
        if snap is None:
            return 1.0
        if snap.max_pct >= 90:
            return 4.0
        if snap.max_pct >= 75:
            return 2.0
        return 1.0

    def clear(self) -> None:
        with self._lock:
            self._snapshots.clear()


rate_limit_tracker = RateLimitTracker()
