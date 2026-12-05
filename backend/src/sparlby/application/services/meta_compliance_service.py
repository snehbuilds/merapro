"""Meta Platform Data Deletion and Deauthorization compliance service."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import secrets
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any

import structlog
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from sparlby.application.publishing.scheduler import rollup_set
from sparlby.domain.context import WorkspaceContext
from sparlby.domain.value_objects.ids import uuid7
from sparlby.domain.value_objects.platform import AccountStatus, Platform
from sparlby.domain.value_objects.posts import VariantState
from sparlby.domain.value_objects.publishing import OPEN_SCHEDULED, ScheduledState
from sparlby.infrastructure.db.models import (
    Comment,
    MetaDeletionRequest,
    Notification,
    PostSet,
    PostVariant,
    PublishedComment,
    ScheduledPost,
    SocialAccount,
    Workspace,
)
from sparlby.infrastructure.db.repositories.audit import AuditEntry, record
from sparlby.infrastructure.db.session import (
    global_transaction,
    system_scan_transaction,
    workspace_transaction,
)

log = structlog.get_logger(__name__)

META_PLATFORMS = (Platform.FACEBOOK.value, Platform.INSTAGRAM.value)
_OPEN_STATES = tuple(s.value for s in OPEN_SCHEDULED)


class InvalidSignedRequest(ValueError):
    """Raised when a Meta signed_request fails format or HMAC-SHA256 verification."""


class MetaAppSecretNotConfigured(RuntimeError):
    """Raised when META_APP_SECRET is not configured on the server."""


@dataclass(frozen=True, slots=True)
class MetaSignedRequest:
    user_id: str
    issued_at: int | None
    algorithm: str


@dataclass(frozen=True, slots=True)
class MetaDeletionResponse:
    url: str
    confirmation_code: str


@dataclass(frozen=True, slots=True)
class MetaDeauthorizeResponse:
    status: str
    confirmation_code: str


@dataclass(frozen=True, slots=True)
class MetaDeletionStatusView:
    confirmation_code: str
    request_type: str
    status: str
    accounts_affected: int
    jobs_cancelled: int
    requested_at: datetime
    completed_at: datetime | None


def _b64url_decode(value: str) -> bytes:
    if not value:
        raise InvalidSignedRequest("Empty base64url segment.")
    padded = value + "=" * (-len(value) % 4)
    try:
        return base64.urlsafe_b64decode(padded.encode("ascii"))
    except Exception as exc:
        raise InvalidSignedRequest("Malformed base64url encoding.") from exc


def parse_signed_request(signed_request: str, app_secret: str) -> MetaSignedRequest:
    """Validate and decode a Meta ``signed_request`` using HMAC-SHA256."""
    if not signed_request or "." not in signed_request:
        raise InvalidSignedRequest("Malformed signed_request.")
    encoded_sig, payload_b64 = signed_request.split(".", 1)
    if not encoded_sig or not payload_b64:
        raise InvalidSignedRequest("Malformed signed_request.")

    sig = _b64url_decode(encoded_sig)
    raw_payload = _b64url_decode(payload_b64)

    try:
        data: Any = json.loads(raw_payload.decode("utf-8"))
    except Exception as exc:
        raise InvalidSignedRequest("Malformed signed_request JSON payload.") from exc
    if not isinstance(data, dict):
        raise InvalidSignedRequest("signed_request payload must be a JSON object.")

    algorithm = str(data.get("algorithm") or "")
    if algorithm.upper() != "HMAC-SHA256":
        raise InvalidSignedRequest("Unsupported signed_request algorithm.")

    expected_sig = hmac.new(
        app_secret.encode("utf-8"), payload_b64.encode("ascii"), hashlib.sha256
    ).digest()
    if not hmac.compare_digest(sig, expected_sig):
        raise InvalidSignedRequest("Invalid signed_request signature.")

    user_id = data.get("user_id")
    if not isinstance(user_id, str) or not user_id.strip():
        raise InvalidSignedRequest("Missing user_id in signed_request.")

    issued_raw = data.get("issued_at")
    issued_at = int(issued_raw) if isinstance(issued_raw, int) else None
    return MetaSignedRequest(user_id=user_id.strip(), issued_at=issued_at, algorithm=algorithm)


class MetaComplianceService:
    """Handles Meta Data Deletion Callbacks, Deauthorization, and public status lookups."""

    def __init__(
        self,
        sm: async_sessionmaker[AsyncSession],
        *,
        app_secret: str | None,
        public_url: str,
        hash_secret: str,
    ) -> None:
        self._sm = sm
        self._app_secret = app_secret
        self._public_url = public_url.rstrip("/")
        self._hash_secret = hash_secret

    def _require_secret(self) -> str:
        if not self._app_secret:
            raise MetaAppSecretNotConfigured("META_APP_SECRET is not configured.")
        return self._app_secret

    def _hash_user_id(self, meta_user_id: str) -> str:
        return hmac.new(
            self._hash_secret.encode("utf-8"),
            meta_user_id.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()

    def _status_url(self, confirmation_code: str) -> str:
        return f"{self._public_url}/data-deletion/status?code={confirmation_code}"

    async def handle_data_deletion(self, signed_request: str) -> MetaDeletionResponse:
        secret = self._require_secret()
        parsed = parse_signed_request(signed_request, secret)
        user_hash = self._hash_user_id(parsed.user_id)
        confirmation_code = secrets.token_urlsafe(18)
        now = datetime.now(UTC)

        workspace_ids = await self._all_workspace_ids()
        accounts_affected = 0
        jobs_cancelled = 0

        for ws_id in workspace_ids:
            a_count, j_count = await self._delete_in_workspace(
                ws_id,
                meta_user_id=parsed.user_id,
                confirmation_code=confirmation_code,
                now=now,
            )
            accounts_affected += a_count
            jobs_cancelled += j_count

        if accounts_affected == 0:
            async with global_transaction(self._sm) as s:
                existing = (
                    await s.execute(
                        select(MetaDeletionRequest)
                        .where(
                            MetaDeletionRequest.meta_user_id_hash == user_hash,
                            MetaDeletionRequest.request_type == "data_deletion",
                            MetaDeletionRequest.status == "completed",
                        )
                        .order_by(MetaDeletionRequest.requested_at.desc())
                        .limit(1)
                    )
                ).scalar_one_or_none()
                if existing is not None:
                    return MetaDeletionResponse(
                        url=self._status_url(existing.confirmation_code),
                        confirmation_code=existing.confirmation_code,
                    )

        async with global_transaction(self._sm) as s:
            s.add(
                MetaDeletionRequest(
                    id=uuid7(),
                    confirmation_code=confirmation_code,
                    meta_user_id_hash=user_hash,
                    request_type="data_deletion",
                    status="completed",
                    accounts_affected=accounts_affected,
                    jobs_cancelled=jobs_cancelled,
                    requested_at=now,
                    completed_at=now,
                )
            )

        log.info(
            "meta.data_deletion_completed",
            confirmation_code=confirmation_code,
            accounts_affected=accounts_affected,
            jobs_cancelled=jobs_cancelled,
        )
        return MetaDeletionResponse(
            url=self._status_url(confirmation_code),
            confirmation_code=confirmation_code,
        )

    async def handle_deauthorize(self, signed_request: str) -> MetaDeauthorizeResponse:
        secret = self._require_secret()
        parsed = parse_signed_request(signed_request, secret)
        user_hash = self._hash_user_id(parsed.user_id)
        confirmation_code = secrets.token_urlsafe(18)
        now = datetime.now(UTC)

        workspace_ids = await self._all_workspace_ids()
        accounts_affected = 0
        jobs_cancelled = 0

        for ws_id in workspace_ids:
            a_count, j_count = await self._deauthorize_in_workspace(
                ws_id,
                meta_user_id=parsed.user_id,
                confirmation_code=confirmation_code,
                now=now,
            )
            accounts_affected += a_count
            jobs_cancelled += j_count

        async with global_transaction(self._sm) as s:
            s.add(
                MetaDeletionRequest(
                    id=uuid7(),
                    confirmation_code=confirmation_code,
                    meta_user_id_hash=user_hash,
                    request_type="deauthorize",
                    status="completed",
                    accounts_affected=accounts_affected,
                    jobs_cancelled=jobs_cancelled,
                    requested_at=now,
                    completed_at=now,
                )
            )

        log.info(
            "meta.deauthorize_completed",
            confirmation_code=confirmation_code,
            accounts_affected=accounts_affected,
            jobs_cancelled=jobs_cancelled,
        )
        return MetaDeauthorizeResponse(status="ok", confirmation_code=confirmation_code)

    async def get_deletion_status(self, confirmation_code: str) -> MetaDeletionStatusView | None:
        code = confirmation_code.strip()
        if not code:
            return None
        async with global_transaction(self._sm) as s:
            row = (
                await s.execute(
                    select(MetaDeletionRequest).where(MetaDeletionRequest.confirmation_code == code)
                )
            ).scalar_one_or_none()
            if row is None:
                return None
            return MetaDeletionStatusView(
                confirmation_code=row.confirmation_code,
                request_type=row.request_type,
                status=row.status,
                accounts_affected=row.accounts_affected,
                jobs_cancelled=row.jobs_cancelled,
                requested_at=row.requested_at,
                completed_at=row.completed_at,
            )

    async def _all_workspace_ids(self) -> list[uuid.UUID]:
        async with system_scan_transaction(self._sm) as s:
            return list((await s.execute(select(Workspace.id))).scalars().all())

    async def _cancel_pending_jobs(self, s: AsyncSession, social_account_id: uuid.UUID) -> int:
        cancelled = 0
        pending_posts = (
            (
                await s.execute(
                    select(ScheduledPost)
                    .where(
                        ScheduledPost.social_account_id == social_account_id,
                        ScheduledPost.state.in_(_OPEN_STATES),
                    )
                    .with_for_update()
                )
            )
            .scalars()
            .all()
        )
        touched_sets: set[uuid.UUID] = set()
        for sp in pending_posts:
            sp.state = ScheduledState.CANCELLED.value
            sp.next_attempt_at = None
            sp.last_error = "cancelled due to Meta data deletion or deauthorization"
            variant = await s.get(PostVariant, sp.post_variant_id)
            if variant is not None and variant.state == VariantState.SCHEDULED.value:
                variant.state = VariantState.APPROVED.value
            touched_sets.add(sp.post_set_id)
            cancelled += 1

        for ps_id in touched_sets:
            ps = await s.get(PostSet, ps_id)
            if ps is not None:
                await rollup_set(s, ps)

        pending_comments = (
            (
                await s.execute(
                    select(PublishedComment)
                    .where(
                        PublishedComment.social_account_id == social_account_id,
                        PublishedComment.state.in_(_OPEN_STATES),
                    )
                    .with_for_update()
                )
            )
            .scalars()
            .all()
        )
        for pc in pending_comments:
            pc.state = ScheduledState.CANCELLED.value
            pc.next_attempt_at = None
            pc.last_error = "cancelled due to Meta data deletion or deauthorization"
            cancelled += 1

        return cancelled

    async def _delete_in_workspace(
        self,
        workspace_id: uuid.UUID,
        *,
        meta_user_id: str,
        confirmation_code: str,
        now: datetime,
    ) -> tuple[int, int]:
        async with workspace_transaction(self._sm, WorkspaceContext(workspace_id)) as s:
            accounts = (
                (
                    await s.execute(
                        select(SocialAccount)
                        .where(
                            SocialAccount.platform.in_(META_PLATFORMS),
                            SocialAccount.external_user_id == meta_user_id,
                        )
                        .with_for_update()
                    )
                )
                .scalars()
                .all()
            )
            if not accounts:
                return 0, 0

            total_jobs = 0
            for account in accounts:
                jobs_cancelled = await self._cancel_pending_jobs(s, account.id)
                total_jobs += jobs_cancelled

                # Anonymize own Meta comments tied to this account; keep analytics rows.
                own_comments = (
                    (
                        await s.execute(
                            select(Comment).where(
                                Comment.social_account_id == account.id,
                                Comment.is_own.is_(True),
                                Comment.author_erased_at.is_(None),
                            )
                        )
                    )
                    .scalars()
                    .all()
                )
                for c in own_comments:
                    c.author_platform_id = None
                    c.author_handle = None
                    c.author_erased_at = now

                platform_value = account.platform
                account.credentials_ct = None
                account.external_user_id = None
                account.handle = f"deleted-{account.id.hex[:8]}"
                account.display_name = None
                account.nickname = "Deleted Meta Account"
                account.avatar_url = None
                account.granted_scopes = []
                account.token_issued_at = None
                account.token_expires_at = None
                account.status = AccountStatus.DISCONNECTED.value
                account.status_reason = "deleted via Meta data deletion request"
                account.disconnected_at = now
                account.health = {}
                account.settings = {}
                account.rate_budget = {}
                account.capabilities_snapshot = {}

                await record(
                    s,
                    AuditEntry(
                        action="meta.data_deletion",
                        actor_type="system",
                        actor_label="meta_webhook",
                        surface="api",
                        workspace_id=workspace_id,
                        subject_type="social_account",
                        subject_id=account.id,
                        social_account_id=account.id,
                        after={
                            "platform": platform_value,
                            "confirmation_code": confirmation_code,
                            "jobs_cancelled": jobs_cancelled,
                        },
                    ),
                )
            return len(accounts), total_jobs

    async def _deauthorize_in_workspace(
        self,
        workspace_id: uuid.UUID,
        *,
        meta_user_id: str,
        confirmation_code: str,
        now: datetime,
    ) -> tuple[int, int]:
        async with workspace_transaction(self._sm, WorkspaceContext(workspace_id)) as s:
            accounts = (
                (
                    await s.execute(
                        select(SocialAccount)
                        .where(
                            SocialAccount.platform.in_(META_PLATFORMS),
                            SocialAccount.external_user_id == meta_user_id,
                            SocialAccount.status != AccountStatus.DISCONNECTED.value,
                        )
                        .with_for_update()
                    )
                )
                .scalars()
                .all()
            )
            if not accounts:
                return 0, 0

            total_jobs = 0
            for account in accounts:
                jobs_cancelled = await self._cancel_pending_jobs(s, account.id)
                total_jobs += jobs_cancelled

                account.credentials_ct = None
                account.token_issued_at = None
                account.token_expires_at = None
                account.status = AccountStatus.DISCONNECTED.value
                account.status_reason = "deauthorized on Meta"
                account.disconnected_at = now

                s.add(
                    Notification(
                        id=uuid7(),
                        workspace_id=workspace_id,
                        kind="account.deauthorized",
                        severity="warning",
                        title=f"{account.nickname}: Meta access was revoked",
                        body="Reconnect this account in Settings if you want to resume publishing.",
                        subject_type="social_account",
                        subject_id=account.id,
                        social_account_id=account.id,
                    )
                )

                await record(
                    s,
                    AuditEntry(
                        action="meta.deauthorized",
                        actor_type="system",
                        actor_label="meta_webhook",
                        surface="api",
                        workspace_id=workspace_id,
                        subject_type="social_account",
                        subject_id=account.id,
                        social_account_id=account.id,
                        after={
                            "platform": account.platform,
                            "confirmation_code": confirmation_code,
                            "jobs_cancelled": jobs_cancelled,
                        },
                    ),
                )
            return len(accounts), total_jobs
