"""Metric sync (M10.2, 10.3): per published post, on an age-tapered cadence.

- Cadence: hourly for the first day, every six hours for the first week, daily to day 30,
  then never (the curve is flat by then; docs/03 §10).
- Snapshots are keyed by (subject, metric, hour), unique in the database, so a re-run in the
  same window writes nothing new (M10 acceptance).
- ``value`` NULL means **not reported** by the platform; it is never written as zero.
- Rate limits: a 429 reschedules that post after the platform's ``Retry-After`` instead of
  losing the window, and each run takes at most ``PER_ACCOUNT`` posts per account in
  round-robin order, so one busy account cannot starve the rest.
"""

from __future__ import annotations

import json
import uuid
from collections import Counter, defaultdict
from datetime import UTC, datetime, timedelta
from decimal import Decimal
from typing import Any

import structlog
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from sparlby.application.events import emit
from sparlby.domain.context import WorkspaceContext
from sparlby.domain.ports.key_provider import KeyProvider
from sparlby.domain.ports.platform_adapter import (
    AuthExpired,
    MetricReading,
    PlatformAdapter,
    PublishError,
    RateLimited,
)
from sparlby.domain.value_objects.ids import uuid7
from sparlby.domain.value_objects.platform import AccountStatus
from sparlby.infrastructure.db.models import (
    MetricSnapshot,
    Notification,
    PublishedPost,
    SocialAccount,
    Workspace,
)
from sparlby.infrastructure.db.repositories.audit import AuditEntry, record
from sparlby.infrastructure.db.session import system_scan_transaction, workspace_transaction
from sparlby.infrastructure.platforms.rate_limit_tracker import (
    rate_limit_tracker,
    token_usage_key,
)

log = structlog.get_logger(__name__)
PER_ACCOUNT = 20
CREDENTIALS_PURPOSE = "social_account.credentials"
METRIC_KEYS = frozenset(
    {
        "impressions",
        "reach",
        "likes",
        "comments",
        "shares",
        "saves",
        "clicks",
        "ctr",
        "engagement_rate",
        "followers",
        "video_views",
    }
)


def next_sync(
    published_at: datetime, now: datetime, *, backoff_multiplier: float = 1.0
) -> datetime | None:
    age = now - published_at
    if age < timedelta(days=1):
        delay = timedelta(hours=1)
    elif age < timedelta(days=7):
        delay = timedelta(hours=6)
    elif age < timedelta(days=30):
        delay = timedelta(days=1)
    elif age < timedelta(days=90):
        delay = timedelta(days=3)
    else:
        return None
    if backoff_multiplier > 1.0:
        delay = min(delay * backoff_multiplier, timedelta(days=2))
    return now + delay


def window(now: datetime) -> datetime:
    return now.replace(minute=0, second=0, microsecond=0)


def _value(v: float | None) -> Decimal | None:
    return None if v is None else Decimal(str(round(v, 6)))


async def write_snapshots(
    s: AsyncSession,
    *,
    workspace_id: uuid.UUID,
    subject_type: str,
    account_id: uuid.UUID,
    readings: list[MetricReading],
    captured_at: datetime,
    published: PublishedPost | None = None,
) -> int:
    rows = [
        {
            "workspace_id": workspace_id,
            "subject_type": subject_type,
            "published_post_id": published.id if published else None,
            "social_account_id": account_id,
            "post_set_id": published.post_set_id if published else None,
            "account_group_id": published.account_group_id if published else None,
            "metric_key": r.metric_key,
            "value": _value(r.value),
            "platform_field": r.platform_field[:200],
            "captured_at": captured_at,
        }
        for r in readings
        if r.metric_key in METRIC_KEYS
    ]
    if not rows:
        return 0
    result = await s.execute(
        insert(MetricSnapshot).values(rows).on_conflict_do_nothing().returning(MetricSnapshot.id)
    )
    return len(result.all())


class MetricsSync:
    def __init__(
        self,
        sm: async_sessionmaker[AsyncSession],
        adapters: dict[str, PlatformAdapter],
        key_provider: KeyProvider,
    ) -> None:
        self._sm = sm
        self._adapters = adapters
        self._kp = key_provider

    async def run(self, now: datetime | None = None) -> dict[str, int]:
        now = now or datetime.now(UTC)
        async with system_scan_transaction(self._sm) as s:
            ws_ids = list(
                (
                    await s.execute(
                        select(Workspace.id).where(
                            Workspace.deleted_at.is_(None), Workspace.archived_at.is_(None)
                        )
                    )
                ).scalars()
            )
        counts: Counter[str] = Counter()
        for ws in ws_ids:
            try:
                counts.update(await self.sync_workspace(ws, now))
            except Exception as exc:  # one workspace must not stop the others
                log.exception(
                    "metrics.workspace_sync_failed",
                    message=(
                        "Metrics synchronization crashed for this workspace; other workspaces "
                        "continue."
                    ),
                    workspace_id=str(ws),
                    error_type=type(exc).__name__,
                )
                counts["error"] += 1
        if counts:
            log.info("metrics.sync", **counts)
        return dict(counts)

    def _creds(self, account: SocialAccount) -> dict[str, Any]:
        raw = self._kp.decrypt(
            str(account.credentials_ct),
            workspace_id=account.workspace_id,
            purpose=CREDENTIALS_PURPOSE,
            record_id=account.id,
        )
        out: dict[str, Any] = json.loads(raw)
        return out

    async def sync_workspace(self, workspace_id: uuid.UUID, now: datetime) -> Counter[str]:
        counts: Counter[str] = Counter()
        async with workspace_transaction(self._sm, WorkspaceContext(workspace_id)) as s:
            due = list(
                (
                    await s.execute(
                        select(PublishedPost)
                        .where(
                            PublishedPost.deleted_at.is_(None), PublishedPost.next_metrics_at <= now
                        )
                        .order_by(PublishedPost.next_metrics_at)
                        .limit(2000)
                    )
                ).scalars()
            )
            accounts = (
                {
                    a.id: a
                    for a in (
                        await s.execute(
                            select(SocialAccount).where(
                                SocialAccount.id.in_({p.social_account_id for p in due})
                            )
                        )
                    ).scalars()
                }
                if due
                else {}
            )
            follower_due = list(
                (
                    await s.execute(
                        select(SocialAccount).where(
                            SocialAccount.status == "active",
                            SocialAccount.credentials_ct.is_not(None),
                        )
                    )
                ).scalars()
            )
        per_account: dict[uuid.UUID, list[PublishedPost]] = defaultdict(list)
        for p in due:
            if len(per_account[p.social_account_id]) < PER_ACCOUNT:
                per_account[p.social_account_id].append(p)
        blocked: set[uuid.UUID] = set()

        def _usage_key(acct: SocialAccount, creds: dict[str, Any]) -> str:
            tok = str(creds.get("access_token") or "")
            if not tok:
                return f"{acct.platform}:{acct.id}"
            plat = (
                "meta" if acct.platform in ("facebook", "instagram", "threads") else acct.platform
            )
            return token_usage_key(plat, tok)

        # Batch-capable adapters (Meta) fetch all due posts for an account at once.
        single_post_lists: list[list[PublishedPost]] = []
        for acct_id, acct_posts in per_account.items():
            account = accounts.get(acct_id)
            adapter = self._adapters.get(acct_posts[0].platform)
            if (
                account is None
                or adapter is None
                or account.status != "active"
                or account.credentials_ct is None
            ):
                for p in acct_posts:
                    counts["skipped"] += 1
                    await self._reschedule(workspace_id, p.id, now + timedelta(hours=6))
                continue
            batch_fn = getattr(adapter, "batch_post_metrics", None)
            if batch_fn is None:
                single_post_lists.append(acct_posts)
                continue
            creds = self._creds(account)
            ukey = _usage_key(account, creds)
            cooldown = rate_limit_tracker.cooldown_seconds(ukey)
            if cooldown > 0:
                blocked.add(account.id)
                for p in acct_posts:
                    await self._reschedule(workspace_id, p.id, now + timedelta(seconds=cooldown))
                    counts["rate_limited"] += 1
                continue
            try:
                by_post: dict[str, list[MetricReading]] = await batch_fn(
                    creds, account.platform_account_id, [p.platform_post_id for p in acct_posts]
                )
            except RateLimited as exc:
                blocked.add(account.id)
                delay = max(60, exc.retry_after or 900)
                for p in acct_posts:
                    await self._reschedule(workspace_id, p.id, now + timedelta(seconds=delay))
                    counts["rate_limited"] += 1
                continue
            except AuthExpired as exc:
                blocked.add(account.id)
                await self._mark_needs_reauth(workspace_id, account.id, exc)
                for p in acct_posts:
                    await self._reschedule(workspace_id, p.id, now + timedelta(hours=6))
                    counts["auth"] += 1
                continue
            except PublishError as exc:
                log.exception(
                    "metrics.post_sync_failed",
                    message=(
                        "Platform request for post metrics failed; the post will be retried in one "
                        "hour."
                    ),
                    workspace_id=str(workspace_id),
                    social_account_id=str(account.id),
                    platform=account.platform,
                    error_type=type(exc).__name__,
                    status=exc.status,
                    retryable=exc.retryable,
                )
                for p in acct_posts:
                    await self._reschedule(workspace_id, p.id, now + timedelta(hours=1))
                    counts["failed"] += 1
                continue
            mult = rate_limit_tracker.backoff_multiplier(ukey)
            async with workspace_transaction(self._sm, WorkspaceContext(workspace_id)) as s:
                for p in acct_posts:
                    pp = await s.get(PublishedPost, p.id, with_for_update=True)
                    if pp is None:
                        continue
                    readings = by_post.get(p.platform_post_id, [])
                    written = await write_snapshots(
                        s,
                        workspace_id=workspace_id,
                        subject_type="post",
                        account_id=pp.social_account_id,
                        readings=readings,
                        captured_at=window(now),
                        published=pp,
                    )
                    pp.metrics_synced_at = now
                    pp.next_metrics_at = next_sync(pp.published_at, now, backoff_multiplier=mult)
                    counts["snapshots"] += written
                    counts["posts"] += 1

        # Round robin across accounts for single-post adapters.
        queue: list[PublishedPost] = []
        for i in range(PER_ACCOUNT):
            queue.extend(lst[i] for lst in single_post_lists if i < len(lst))
        for p in queue:
            account = accounts.get(p.social_account_id)
            adapter = self._adapters.get(p.platform)
            if (
                account is None
                or adapter is None
                or account.status != "active"
                or account.credentials_ct is None
            ):
                counts["skipped"] += 1
                await self._reschedule(workspace_id, p.id, now + timedelta(hours=6))
                continue
            if account.id in blocked:
                counts["deferred"] += 1
                continue
            creds = self._creds(account)
            ukey = _usage_key(account, creds)
            cooldown = rate_limit_tracker.cooldown_seconds(ukey)
            if cooldown > 0:
                blocked.add(account.id)
                await self._reschedule(workspace_id, p.id, now + timedelta(seconds=cooldown))
                counts["rate_limited"] += 1
                continue
            try:
                readings = await adapter.post_metrics(
                    creds, account.platform_account_id, p.platform_post_id
                )
            except RateLimited as exc:
                blocked.add(account.id)
                log.warning(
                    "metrics.post_rate_limited",
                    message=(
                        "Platform rate-limited post metrics; the post will be retried after the "
                        "platform delay."
                    ),
                    workspace_id=str(workspace_id),
                    social_account_id=str(account.id),
                    platform=p.platform,
                    published_post_id=str(p.id),
                    retry_after=exc.retry_after,
                )
                await self._reschedule(
                    workspace_id, p.id, now + timedelta(seconds=max(60, exc.retry_after or 900))
                )
                counts["rate_limited"] += 1
                continue
            except AuthExpired as exc:
                blocked.add(account.id)
                log.warning(
                    "metrics.post_auth_expired",
                    message=(
                        "Platform authorization expired while reading post metrics; reconnect is "
                        "required."
                    ),
                    workspace_id=str(workspace_id),
                    social_account_id=str(account.id),
                    platform=p.platform,
                    published_post_id=str(p.id),
                    error_type=type(exc).__name__,
                )
                await self._mark_needs_reauth(workspace_id, account.id, exc)
                await self._reschedule(workspace_id, p.id, now + timedelta(hours=6))
                counts["auth"] += 1
                continue
            except PublishError as exc:
                log.exception(
                    "metrics.post_sync_failed",
                    message=(
                        "Platform request for post metrics failed; the post will be retried in one "
                        "hour."
                    ),
                    workspace_id=str(workspace_id),
                    social_account_id=str(account.id),
                    platform=p.platform,
                    published_post_id=str(p.id),
                    error_type=type(exc).__name__,
                    status=exc.status,
                    retryable=exc.retryable,
                )
                await self._reschedule(workspace_id, p.id, now + timedelta(hours=1))
                counts["failed"] += 1
                continue
            async with workspace_transaction(self._sm, WorkspaceContext(workspace_id)) as s:
                pp = await s.get(PublishedPost, p.id, with_for_update=True)
                if pp is None:
                    continue
                written = await write_snapshots(
                    s,
                    workspace_id=workspace_id,
                    subject_type="post",
                    account_id=pp.social_account_id,
                    readings=readings,
                    captured_at=window(now),
                    published=pp,
                )
                pp.metrics_synced_at = now
                mult = rate_limit_tracker.backoff_multiplier(ukey)
                pp.next_metrics_at = next_sync(
                    pp.published_at, now, backoff_multiplier=mult
                )
                counts["snapshots"] += written
                counts["posts"] += 1
        # Followers, once a day per account.
        day = now.replace(hour=0, minute=0, second=0, microsecond=0)
        for account in follower_due:
            adapter = self._adapters.get(account.platform)
            if adapter is None or account.id in blocked:
                continue
            async with workspace_transaction(self._sm, WorkspaceContext(workspace_id)) as s:
                have = await s.scalar(
                    select(MetricSnapshot.id).where(
                        MetricSnapshot.subject_type == "account",
                        MetricSnapshot.social_account_id == account.id,
                        MetricSnapshot.captured_at == day,
                    )
                )
            if have:
                continue
            try:
                readings = await adapter.account_metrics(
                    self._creds(account), account.platform_account_id
                )
            except AuthExpired as exc:
                log.warning(
                    "metrics.account_auth_expired",
                    message=(
                        "Platform authorization expired while reading account metrics; "
                        "reconnect is required."
                    ),
                    workspace_id=str(workspace_id),
                    social_account_id=str(account.id),
                    platform=account.platform,
                    error_type=type(exc).__name__,
                )
                await self._mark_needs_reauth(workspace_id, account.id, exc)
                continue
            except PublishError as exc:
                log.exception(
                    "metrics.account_sync_failed",
                    message=(
                        "Platform request for account metrics failed; it will be retried on the "
                        "next sync."
                    ),
                    workspace_id=str(workspace_id),
                    social_account_id=str(account.id),
                    platform=account.platform,
                    error_type=type(exc).__name__,
                    status=exc.status,
                    retryable=exc.retryable,
                )
                continue
            async with workspace_transaction(self._sm, WorkspaceContext(workspace_id)) as s:
                counts["account_snapshots"] += await write_snapshots(
                    s,
                    workspace_id=workspace_id,
                    subject_type="account",
                    account_id=account.id,
                    readings=readings,
                    captured_at=day,
                )
        if counts.get("posts"):
            async with workspace_transaction(self._sm, WorkspaceContext(workspace_id)) as s:
                await emit(s, workspace_id, "metrics.synced", payload={"posts": counts["posts"]})
        return counts

    async def backfill_workspace(
        self,
        workspace_id: uuid.UUID,
        *,
        days: int = 90,
        limit_per_account: int = 25,
        now: datetime | None = None,
    ) -> dict[str, int]:
        """Import historical posts from connected platforms and immediately sync their metrics."""
        now = now or datetime.now(UTC)
        since = now - timedelta(days=days)
        async with workspace_transaction(self._sm, WorkspaceContext(workspace_id)) as s:
            accounts = list(
                (
                    await s.execute(
                        select(SocialAccount).where(
                            SocialAccount.status == "active",
                            SocialAccount.credentials_ct.is_not(None),
                        )
                    )
                ).scalars()
            )
            existing_rows = (
                await s.execute(
                    select(PublishedPost.social_account_id, PublishedPost.platform_post_id).where(
                        PublishedPost.deleted_at.is_(None)
                    )
                )
            ).all()
        existing_keys = {(row[0], row[1]) for row in existing_rows}

        to_insert: list[dict[str, Any]] = []
        for account in accounts:
            adapter = self._adapters.get(account.platform)
            list_fn = getattr(adapter, "list_recent_posts", None) if adapter else None
            if list_fn is None:
                continue
            creds = self._creds(account)
            tok = str(creds.get("access_token") or "")
            plat = (
                "meta"
                if account.platform in ("facebook", "instagram", "threads")
                else account.platform
            )
            ukey = token_usage_key(plat, tok) if tok else f"{account.platform}:{account.id}"
            if rate_limit_tracker.cooldown_seconds(ukey) > 0:
                continue
            try:
                posts = await list_fn(
                    creds,
                    account.platform_account_id,
                    since=since,
                    limit=limit_per_account,
                )
            except AuthExpired as exc:
                await self._mark_needs_reauth(workspace_id, account.id, exc)
                continue
            except (RateLimited, PublishError):
                continue
            for item in posts:
                pid = str(item.get("platform_post_id") or "")
                if not pid or (account.id, pid) in existing_keys:
                    continue
                existing_keys.add((account.id, pid))
                to_insert.append(
                    {
                        "id": uuid7(),
                        "workspace_id": workspace_id,
                        "social_account_id": account.id,
                        "platform": account.platform,
                        "platform_post_id": pid,
                        "permalink": item.get("permalink"),
                        "excerpt": item.get("excerpt"),
                        "published_at": item["published_at"],
                        "next_metrics_at": now,
                    }
                )

        imported = 0
        async with workspace_transaction(self._sm, WorkspaceContext(workspace_id)) as s:
            for row in to_insert:
                s.add(PublishedPost(**row))
                imported += 1
            # Also queue any existing posts in the window that were never synced or stopped at 30d.
            stale = list(
                (
                    await s.execute(
                        select(PublishedPost).where(
                            PublishedPost.deleted_at.is_(None),
                            PublishedPost.published_at >= since,
                            (
                                PublishedPost.metrics_synced_at.is_(None)
                                | PublishedPost.next_metrics_at.is_(None)
                            ),
                        )
                    )
                ).scalars()
            )
            for pp in stale:
                pp.next_metrics_at = now

        sync_counts = await self.sync_workspace(workspace_id, now)
        return {"imported": imported, **{k: int(v) for k, v in sync_counts.items()}}

    async def _reschedule(self, workspace_id: uuid.UUID, post_id: uuid.UUID, at: datetime) -> None:
        async with workspace_transaction(self._sm, WorkspaceContext(workspace_id)) as s:
            pp = await s.get(PublishedPost, post_id, with_for_update=True)
            if pp is not None:
                pp.next_metrics_at = at

    async def _mark_needs_reauth(
        self, workspace_id: uuid.UUID, account_id: uuid.UUID, exc: AuthExpired
    ) -> None:
        """Surface an expired analytics grant once instead of retrying it invisibly forever."""
        async with workspace_transaction(self._sm, WorkspaceContext(workspace_id)) as s:
            account = await s.get(SocialAccount, account_id, with_for_update=True)
            if account is None or account.status != AccountStatus.ACTIVE.value:
                return
            reason = " ".join(exc.message.split())[:200]
            account.status = AccountStatus.NEEDS_REAUTH.value
            account.status_reason = reason
            account.health = {**account.health, "token_valid": False, "last_error": reason}
            s.add(
                Notification(
                    id=uuid7(),
                    workspace_id=workspace_id,
                    kind="account.needs_reauth",
                    severity="critical",
                    title=f"{account.nickname} needs reconnecting",
                    body=(
                        "Analytics access expired; publishing for this account is paused until it "
                        "reconnects."
                    ),
                    subject_type="social_account",
                    subject_id=account.id,
                    social_account_id=account.id,
                )
            )
            await record(
                s,
                AuditEntry(
                    action="account.needs_reauth",
                    actor_type="system",
                    surface="worker",
                    workspace_id=workspace_id,
                    subject_type="social_account",
                    subject_id=account.id,
                    social_account_id=account.id,
                    after={"reason": reason, "during": "metrics_sync"},
                ),
            )
            await emit(
                s,
                workspace_id,
                "account.needs_reauth",
                subject_type="social_account",
                subject_id=account.id,
                social_account_id=account.id,
            )
