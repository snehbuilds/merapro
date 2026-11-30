"""Unit tests for Phase 3: Meta batching, rate-limit header tracking, and adaptive sync backoff."""

from __future__ import annotations

import json
from datetime import UTC, datetime, timedelta
from typing import Any

import httpx
import pytest

from sparlby.application.analytics.sync import next_sync
from sparlby.domain.ports.platform_adapter import RateLimited
from sparlby.infrastructure.platforms.adapters.http import PlatformHTTP
from sparlby.infrastructure.platforms.adapters.meta import (
    GRAPH,
    FacebookPageAdapter,
    InstagramAdapter,
    execute_batch,
)
from sparlby.infrastructure.platforms.rate_limit_tracker import (
    RateLimitTracker,
    rate_limit_tracker,
    token_usage_key,
)


def _batch_transport(
    calls: list[list[dict[str, Any]]],
    *,
    headers: dict[str, str] | None = None,
    responder: Any = None,
) -> httpx.MockTransport:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.method == "POST"
        assert str(request.url) == GRAPH
        form = dict(x.split("=", 1) for x in request.content.decode().split("&"))
        from urllib.parse import unquote_plus

        batch = json.loads(unquote_plus(form["batch"]))
        calls.append(batch)
        if responder is not None:
            return responder(batch)
        items = [
            {
                "code": 200,
                "body": json.dumps(
                    {
                        "data": [{"values": [{"value": 42}]}],
                        "reactions": {"summary": {"total_count": 7}},
                        "comments": {"summary": {"total_count": 2}},
                        "shares": {"count": 1},
                    }
                ),
            }
            for _ in batch
        ]
        return httpx.Response(200, json=items, headers=headers or {})

    return httpx.MockTransport(handler)


def test_rate_limit_tracker_parses_meta_headers_and_computes_backoff() -> None:
    tracker = RateLimitTracker()
    key = "meta:abc"

    # Normal usage (< 75%)
    snap = tracker.record_headers(
        key,
        {"x-app-usage": json.dumps({"call_count": 30, "total_cputime": 10, "total_time": 5})},
        now=1000.0,
    )
    assert snap is not None
    assert snap.max_pct == 30.0
    assert tracker.cooldown_seconds(key, now=1000.0) == 0
    assert tracker.backoff_multiplier(key, now=1000.0) == 1.0

    # Elevated usage (75-89%) -> 2x adaptive backoff
    tracker.record_headers(
        key,
        {
            "x-business-use-case-usage": json.dumps(
                {
                    "biz_1": [
                        {"type": "pages", "call_count": 82, "total_cputime": 20, "total_time": 15}
                    ]
                }
            )
        },
        now=1000.0,
    )
    assert tracker.cooldown_seconds(key, now=1000.0) == 0
    assert tracker.backoff_multiplier(key, now=1000.0) == 2.0

    # Critical usage (>= 95% with regain time) -> proactive cooldown + 4x backoff
    tracker.record_headers(
        key,
        {
            "x-business-use-case-usage": json.dumps(
                {
                    "biz_1": [
                        {
                            "type": "pages",
                            "call_count": 96,
                            "total_cputime": 40,
                            "total_time": 20,
                            "estimated_time_to_regain_access": 10,
                        }
                    ]
                }
            )
        },
        now=1000.0,
    )
    assert tracker.cooldown_seconds(key, now=1000.0) == 600
    assert tracker.backoff_multiplier(key, now=1000.0) == 4.0


async def test_meta_batch_chunks_at_50_operations_and_records_usage_headers() -> None:
    rate_limit_tracker.clear()
    calls: list[list[dict[str, Any]]] = []
    app_usage = json.dumps({"call_count": 80, "total_cputime": 10, "total_time": 5})
    http = PlatformHTTP(
        transport=_batch_transport(
            calls,
            headers={"x-app-usage": app_usage},
        )
    )
    requests = [
        {"method": "GET", "relative_url": f"post_{i}/insights?metric=views"} for i in range(65)
    ]
    results = await execute_batch(http, "tok-123", requests)
    assert len(results) == 65
    assert [len(c) for c in calls] == [50, 15]
    assert rate_limit_tracker.backoff_multiplier(token_usage_key("meta", "tok-123")) == 2.0


async def test_facebook_and_instagram_batch_post_metrics() -> None:
    calls: list[list[dict[str, Any]]] = []
    http = PlatformHTTP(transport=_batch_transport(calls))

    fb = FacebookPageAdapter(http)
    fb_out = await fb.batch_post_metrics({"access_token": "tok"}, "page-1", ["p1", "p2"])
    # 2 posts * 4 calls each = 8 sub-requests in 1 HTTP POST
    assert len(calls) == 1
    assert len(calls[0]) == 8
    assert {r.metric_key: r.value for r in fb_out["p1"]}["likes"] == 7.0
    assert {r.metric_key: r.value for r in fb_out["p2"]}["impressions"] == 42.0

    calls.clear()
    ig = InstagramAdapter(http, poll_seconds=0)
    ig_out = await ig.batch_post_metrics({"access_token": "tok"}, "ig-1", ["m1", "m2", "m3"])
    # 3 posts * 6 calls each = 18 sub-requests in 1 HTTP POST
    assert len(calls) == 1
    assert len(calls[0]) == 18
    assert {r.metric_key: r.value for r in ig_out["m3"]}["saves"] == 42.0


async def test_meta_batch_raises_rate_limited_on_item_error_code() -> None:
    calls: list[list[dict[str, Any]]] = []

    def responder(_batch: list[dict[str, Any]]) -> httpx.Response:
        err = {"error": {"code": 613, "message": "Calls to this api have exceeded the rate limit."}}
        return httpx.Response(
            200,
            json=[{"code": 400, "body": json.dumps(err)}],
        )

    http = PlatformHTTP(transport=_batch_transport(calls, responder=responder))
    with pytest.raises(RateLimited):
        await execute_batch(http, "tok-rl", [{"method": "GET", "relative_url": "p1/insights"}])


def test_adaptive_next_sync_scales_with_backoff_multiplier() -> None:
    now = datetime(2026, 12, 1, 12, 0, tzinfo=UTC)
    published = now - timedelta(hours=2)
    assert next_sync(published, now, backoff_multiplier=1.0) == now + timedelta(hours=1)
    assert next_sync(published, now, backoff_multiplier=2.0) == now + timedelta(hours=2)
    assert next_sync(published, now, backoff_multiplier=4.0) == now + timedelta(hours=4)
