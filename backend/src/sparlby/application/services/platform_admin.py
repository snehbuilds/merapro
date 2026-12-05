"""Platform admin control plane: aggregate-only tenant usage, human MFA and audited actions."""

from __future__ import annotations

import asyncio
import hmac
import time
import uuid
from collections.abc import Mapping
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from typing import Final

import jwt
import structlog
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from sparlby.application.context import AuthenticatedUser, RequestMeta
from sparlby.application.errors import (
    AuthenticationFailed,
    ConflictError,
    Forbidden,
    NotFoundError,
    ServiceUnavailableError,
)
from sparlby.application.services.auth_service import AuthService
from sparlby.application.services.security_service import SecurityService
from sparlby.domain.context import WorkspaceContext
from sparlby.domain.value_objects.platform import AccountStatus
from sparlby.infrastructure.db.models import (
    PostSet,
    PublishedPost,
    RefreshToken,
    SocialAccount,
    User,
    Workspace,
    WorkspaceMember,
)
from sparlby.infrastructure.db.repositories.audit import AuditEntry, record
from sparlby.infrastructure.db.session import (
    global_transaction,
    system_scan_transaction,
    workspace_transaction,
)

READ_GRANT_TTL_SECONDS: Final = 300
ROLLUP_INTERVAL_SECONDS: Final = 300
MAX_ROLLUP_AGE_SECONDS: Final = 900
READ_GRANT_AUDIENCE: Final = "sparlby-platform-admin-read"
log = structlog.get_logger(__name__)


@dataclass(frozen=True, slots=True)
class UsageCounts:
    workspace_count: int = 0
    connected_account_count: int = 0
    post_count: int = 0
    published_post_count: int = 0

    def add(self, other: UsageCounts) -> UsageCounts:
        return UsageCounts(
            self.workspace_count + other.workspace_count,
            self.connected_account_count + other.connected_account_count,
            self.post_count + other.post_count,
            self.published_post_count + other.published_post_count,
        )


@dataclass(frozen=True, slots=True)
class UsageSnapshot:
    totals: UsageCounts
    by_user: Mapping[uuid.UUID, UsageCounts]
    created: float


@dataclass(frozen=True, slots=True)
class UserSummary:
    user_id: uuid.UUID
    blocked: bool
    email_verified: bool
    usage: UsageCounts


@dataclass(frozen=True, slots=True)
class Overview:
    user_count: int
    blocked_user_count: int
    verified_user_count: int
    usage: UsageCounts


class PlatformAdminService:
    def __init__(
        self,
        sm: async_sessionmaker[AsyncSession],
        security: SecurityService,
        auth: AuthService,
        admin_ids: tuple[uuid.UUID, ...],
        secret: str,
    ) -> None:
        self._sm = sm
        self._security = security
        self._auth = auth
        self._admin_ids = frozenset(admin_ids)
        self._read_key = hmac.digest(secret.encode(), READ_GRANT_AUDIENCE.encode(), "sha256")
        self._usage: UsageSnapshot | None = None

    async def run_rollup_worker(self) -> None:
        """Background only. HTTP handlers never enter the system workspace scanner."""
        if not self._admin_ids:
            return
        while True:
            try:
                self._usage = await self._collect_usage()
            except Exception as exc:
                log.warning("platform_admin.rollup_failed", error_type=type(exc).__name__)
            await asyncio.sleep(ROLLUP_INTERVAL_SECONDS)

    async def _collect_usage(self) -> UsageSnapshot:
        """Export only counts from each tenant transaction, never raw tenant data."""
        totals = UsageCounts()
        by_user: dict[uuid.UUID, UsageCounts] = {}
        cursor: uuid.UUID | None = None
        while True:
            statement = (
                select(Workspace.id)
                .where(Workspace.archived_at.is_(None), Workspace.deleted_at.is_(None))
                .order_by(Workspace.id)
                .limit(100)
            )
            if cursor is not None:
                statement = statement.where(Workspace.id > cursor)
            async with system_scan_transaction(self._sm) as session:
                workspace_ids = (await session.scalars(statement)).all()
            if not workspace_ids:
                break
            for workspace_id in workspace_ids:
                workspace_totals, workspace_users = await self._workspace_usage(workspace_id)
                totals = totals.add(workspace_totals)
                for user_id, usage in workspace_users.items():
                    by_user[user_id] = by_user.get(user_id, UsageCounts()).add(usage)
            cursor = workspace_ids[-1]
        return UsageSnapshot(totals=totals, by_user=by_user, created=time.monotonic())

    async def _workspace_usage(
        self, workspace_id: uuid.UUID
    ) -> tuple[UsageCounts, dict[uuid.UUID, UsageCounts]]:
        """A post means one non-archived Sparlby post set; publishes count articles
        sent by Sparlby per destination and exclude externally imported activity.
        """
        async with workspace_transaction(self._sm, WorkspaceContext(workspace_id)) as session:
            members = (
                await session.scalars(
                    select(WorkspaceMember.user_id).where(
                        WorkspaceMember.workspace_id == workspace_id
                    )
                )
            ).all()
            accounts: dict[uuid.UUID | None, int] = {
                owner: count
                for owner, count in (
                    await session.execute(
                        select(SocialAccount.connected_by, func.count())
                        .where(
                            SocialAccount.workspace_id == workspace_id,
                            SocialAccount.status == AccountStatus.ACTIVE.value,
                        )
                        .group_by(SocialAccount.connected_by)
                    )
                ).all()
            }
            posts: dict[uuid.UUID | None, int] = {
                author: count
                for author, count in (
                    await session.execute(
                        select(PostSet.created_by_user_id, func.count())
                        .where(PostSet.workspace_id == workspace_id, PostSet.archived_at.is_(None))
                        .group_by(PostSet.created_by_user_id)
                    )
                ).all()
            }
            publishes: dict[uuid.UUID | None, int] = {
                author: count
                for author, count in (
                    await session.execute(
                        select(PostSet.created_by_user_id, func.count(PublishedPost.id))
                        .select_from(PublishedPost)
                        .join(PostSet, PublishedPost.post_set_id == PostSet.id)
                        .where(
                            PublishedPost.workspace_id == workspace_id,
                            PostSet.workspace_id == workspace_id,
                            PublishedPost.deleted_at.is_(None),
                        )
                        .group_by(PostSet.created_by_user_id)
                    )
                ).all()
            }
        member_ids = set(members)
        attributed_ids = member_ids | set(accounts) | set(posts) | set(publishes)
        by_user = {
            user_id: UsageCounts(
                workspace_count=int(user_id in member_ids),
                connected_account_count=accounts.get(user_id, 0),
                post_count=posts.get(user_id, 0),
                published_post_count=publishes.get(user_id, 0),
            )
            for user_id in attributed_ids
            if user_id is not None
        }
        return (
            UsageCounts(1, sum(accounts.values()), sum(posts.values()), sum(publishes.values())),
            by_user,
        )

    def _current_snapshot(self) -> UsageSnapshot:
        snapshot = self._usage
        if snapshot is None or time.monotonic() - snapshot.created > MAX_ROLLUP_AGE_SECONDS:
            raise ServiceUnavailableError(
                "Usage totals are temporarily unavailable. Try again shortly.",
                code="platform_admin_stats_unavailable",
            )
        return snapshot

    async def _actor(
        self, session: AsyncSession, actor: AuthenticatedUser, *, lock: bool = False
    ) -> User:
        if actor.is_api_key or actor.user_id not in self._admin_ids:
            raise Forbidden("Platform admin access is required.", code="platform_admin_required")
        user = await session.get(User, actor.user_id, with_for_update=lock)
        if (
            user is None
            or user.deleted_at is not None
            or user.suspended_at is not None
            or user.email_verified_at is None
            or user.mfa_enabled_at is None
            or not user.totp_secret_ct
        ):
            raise Forbidden(
                "A verified platform admin account with an authenticator is required.",
                code="platform_admin_mfa_required",
            )
        return user

    async def _step_up(self, actor: AuthenticatedUser, proof: str, meta: RequestMeta) -> int:
        async with global_transaction(self._sm) as session:
            user = await self._actor(session, actor, lock=True)
            accepted = self._security.check_code(session, user, proof, meta, recovery_ok=False)
            token_version = user.token_version
        # Keep failed-attempt counters even though access is denied.
        if not accepted:
            raise AuthenticationFailed(
                "Use a new code from your authenticator.", code="invalid_mfa_code"
            )
        return token_version

    async def unlock(self, actor: AuthenticatedUser, proof: str, meta: RequestMeta) -> str:
        token_version = await self._step_up(actor, proof, meta)
        now = datetime.now(UTC)
        return jwt.encode(
            {
                "aud": READ_GRANT_AUDIENCE,
                "sub": str(actor.user_id),
                "tv": token_version,
                "iat": now,
                "exp": now + timedelta(seconds=READ_GRANT_TTL_SECONDS),
            },
            self._read_key,
            algorithm="HS256",
        )

    async def _check_read(
        self, session: AsyncSession, actor: AuthenticatedUser, read_grant: str
    ) -> None:
        user = await self._actor(session, actor)
        try:
            claims = jwt.decode(
                read_grant,
                self._read_key,
                algorithms=["HS256"],
                audience=READ_GRANT_AUDIENCE,
                options={"require": ["aud", "sub", "tv", "iat", "exp"]},
            )
            if claims["sub"] == str(user.id) and claims["tv"] == user.token_version:
                return
        except jwt.InvalidTokenError as exc:
            raise Forbidden(
                "Unlock platform admin with your authenticator.",
                code="platform_admin_unlock_required",
            ) from exc
        raise Forbidden(
            "Unlock platform admin with your authenticator.", code="platform_admin_unlock_required"
        )

    async def overview(self, actor: AuthenticatedUser, read_grant: str) -> Overview:
        async with global_transaction(self._sm) as session:
            await self._check_read(session, actor, read_grant)
            live = (
                await session.execute(
                    select(
                        func.count(),
                        func.count().filter(User.suspended_at.is_not(None)),
                        func.count().filter(User.email_verified_at.is_not(None)),
                    ).where(User.deleted_at.is_(None))
                )
            ).one()
            return Overview(live[0], live[1], live[2], self._current_snapshot().totals)

    async def lookup(self, actor: AuthenticatedUser, read_grant: str, lookup: str) -> UserSummary:
        async with global_transaction(self._sm) as session:
            await self._check_read(session, actor, read_grant)
            lookup = lookup.strip()
            try:
                user_id = uuid.UUID(lookup)
                criteria = User.id == user_id
            except ValueError:
                criteria = User.email == lookup
            row = (
                await session.execute(
                    select(User.id, User.suspended_at, User.email_verified_at).where(
                        User.deleted_at.is_(None), criteria
                    )
                )
            ).one_or_none()
            if row is None:
                raise NotFoundError("No matching user.", code="user_not_found")
            usage = self._current_snapshot().by_user.get(row[0], UsageCounts())
            return UserSummary(row[0], row[1] is not None, row[2] is not None, usage)

    def _protect_target(self, target: uuid.UUID) -> None:
        # Protect all configured admin IDs (including the actor), not just the last.
        if target in self._admin_ids:
            raise ConflictError(
                "Platform admin accounts cannot be changed from this dashboard.",
                code="protected_platform_admin",
            )

    @staticmethod
    async def _target(session: AsyncSession, target: uuid.UUID, *, lock: bool) -> User:
        user = await session.get(User, target, with_for_update=lock)
        if user is None or user.deleted_at is not None:
            raise NotFoundError("No matching user.", code="user_not_found")
        return user

    async def set_blocked(
        self,
        actor: AuthenticatedUser,
        target: uuid.UUID,
        *,
        blocked: bool,
        proof: str,
        reason: str,
        meta: RequestMeta,
    ) -> None:
        version = await self._step_up(actor, proof, meta)
        self._protect_target(target)
        async with global_transaction(self._sm) as session:
            acting = await self._actor(session, actor, lock=True)
            if acting.token_version != version:
                raise AuthenticationFailed("Sign in again.", code="invalid_token")
            # Login, refresh and password reset lock the user before credential rows.
            subject = await self._target(session, target, lock=True)
            if (subject.suspended_at is not None) == blocked:
                return
            if blocked:
                stamped = datetime.now(UTC)
                subject.suspended_at = stamped
                subject.credentials_revoked_at = stamped
                subject.token_version += 1
                await session.execute(
                    update(RefreshToken)
                    .where(RefreshToken.user_id == target, RefreshToken.revoked_at.is_(None))
                    .values(revoked_at=stamped, revoked_reason="platform_admin_block")
                )
            else:
                subject.suspended_at = None
            await self._audit(
                session, actor, target, "block" if blocked else "unblock", reason, meta
            )

    async def request_reset(
        self,
        actor: AuthenticatedUser,
        target: uuid.UUID,
        *,
        proof: str,
        reason: str,
        meta: RequestMeta,
    ) -> None:
        version = await self._step_up(actor, proof, meta)
        self._protect_target(target)
        async with global_transaction(self._sm) as session:
            acting = await self._actor(session, actor, lock=True)
            if acting.token_version != version:
                raise AuthenticationFailed("Sign in again.", code="invalid_token")
            await self._target(session, target, lock=False)
            await self._audit(session, actor, target, "request_password_reset", reason, meta)
        await self._auth.request_password_reset_for_user(target, meta)

    @staticmethod
    async def _audit(
        session: AsyncSession,
        actor: AuthenticatedUser,
        target: uuid.UUID,
        action: str,
        reason: str,
        meta: RequestMeta,
    ) -> None:
        await record(
            session,
            AuditEntry(
                action=f"platform_admin.{action}",
                actor_type="user",
                actor_id=actor.user_id,
                subject_type="user",
                subject_id=target,
                surface=meta.surface,
                request_id=meta.request_id,
                extra={"reason": reason},
            ),
        )
