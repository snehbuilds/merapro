"""Regression tests for the Sparlby platform-admin boundary."""

from __future__ import annotations

import time
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from types import SimpleNamespace
from unittest.mock import AsyncMock, Mock
from uuid import UUID, uuid4

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.ext.asyncio import AsyncSession

from sparlby.api.deps import current_human, request_meta
from sparlby.api.v1.routers.platform_admin import router
from sparlby.application.context import ApiKeyGrant, AuthenticatedUser, RequestMeta
from sparlby.application.errors import AuthenticationFailed, ConflictError, Forbidden
from sparlby.application.services import platform_admin
from sparlby.application.services.platform_admin import (
    PlatformAdminService,
    UsageCounts,
    UsageSnapshot,
)
from sparlby.infrastructure.db.models import User


@pytest.fixture
def harness(monkeypatch: pytest.MonkeyPatch) -> SimpleNamespace:
    admin_id = uuid4()
    target = User(id=uuid4(), token_version=3, email="target@example.test")
    admin = User(
        id=admin_id,
        token_version=8,
        email="operator@example.test",
        mfa_enabled_at=datetime.now(UTC),
        email_verified_at=datetime.now(UTC),
        totp_secret_ct="not-a-real-secret",
    )
    actor = AuthenticatedUser(admin_id, admin.email, "Operator")
    db = AsyncMock(spec=AsyncSession)
    db.get.side_effect = lambda model, user_id, **kw: {admin.id: admin, target.id: target}.get(
        user_id
    )
    db.execute.return_value = Mock()
    db.execute.return_value.one_or_none.return_value = (target.id, None, datetime.now(UTC))
    db.execute.return_value.one.return_value = (7, 1, 6)

    @asynccontextmanager
    async def tx(_sm: object) -> AsyncIterator[AsyncSession]:
        yield db

    monkeypatch.setattr(platform_admin, "global_transaction", tx)
    audit = AsyncMock()
    monkeypatch.setattr(platform_admin, "record", audit)
    security = Mock()
    security.check_code.side_effect = lambda session, user, proof, meta, **kw: proof == "123456"
    auth = Mock()
    auth.request_password_reset_for_user = AsyncMock()
    service = PlatformAdminService(
        Mock(), security, auth, (admin_id,), "test-only-signing-material"
    )
    usage = UsageCounts(2, 3, 4, 5)
    service._usage = UsageSnapshot(usage, {target.id: usage}, time.monotonic())
    return SimpleNamespace(
        service=service,
        actor=actor,
        admin=admin,
        target=target,
        db=db,
        audit=audit,
        security=security,
        auth=auth,
    )


@pytest.mark.asyncio
async def test_workspace_admin_api_key_or_no_mfa_cannot_unlock(harness: SimpleNamespace) -> None:
    service = harness.service
    outsider = AuthenticatedUser(uuid4(), "outsider@example.test", "Workspace Admin")
    with pytest.raises(Forbidden, match="Platform admin access"):
        await service.unlock(outsider, "123456", RequestMeta())

    actor = harness.actor
    api_key = AuthenticatedUser(
        actor.user_id,
        actor.email,
        actor.display_name,
        api_key=ApiKeyGrant(uuid4(), uuid4(), frozenset({"read"})),
    )
    with pytest.raises(Forbidden, match="Platform admin access"):
        await service.unlock(api_key, "123456", RequestMeta())

    harness.admin.mfa_enabled_at = None
    with pytest.raises(Forbidden, match="authenticator"):
        await service.unlock(actor, "123456", RequestMeta())
    harness.admin.mfa_enabled_at = datetime.now(UTC)
    harness.admin.email_verified_at = None
    with pytest.raises(Forbidden, match="verified"):
        await service.unlock(actor, "123456", RequestMeta())
    harness.security.check_code.assert_not_called()


@pytest.mark.asyncio
async def test_read_grant_requires_fresh_totp_and_current_token_version(
    harness: SimpleNamespace,
) -> None:
    service = harness.service
    actor = harness.actor
    with pytest.raises(AuthenticationFailed, match="new code"):
        await service.unlock(actor, "000000", RequestMeta())

    grant = await service.unlock(actor, "123456", RequestMeta())
    assert harness.security.check_code.call_args.kwargs == {"recovery_ok": False}
    assert (await service.overview(actor, grant)).user_count == 7
    harness.admin.token_version += 1
    with pytest.raises(Forbidden, match="Unlock platform admin"):
        await service.overview(actor, grant)
    with pytest.raises(Forbidden, match="Unlock platform admin"):
        await service.overview(actor, "not-a-grant")


@pytest.mark.asyncio
async def test_block_and_unblock_revoke_credentials_without_restoring_them(
    harness: SimpleNamespace,
) -> None:
    service, actor, target = harness.service, harness.actor, harness.target
    meta = RequestMeta(request_id="admin-test")
    with pytest.raises(ConflictError, match="Platform admin accounts"):
        await service.set_blocked(
            actor, actor.user_id, blocked=True, proof="123456", reason="test", meta=meta
        )
    harness.audit.assert_not_awaited()

    await service.set_blocked(
        actor, target.id, blocked=True, proof="123456", reason="confirmed abuse", meta=meta
    )
    assert target.suspended_at is not None
    assert target.credentials_revoked_at == target.suspended_at
    assert target.token_version == 4
    assert harness.db.execute.await_count == 1
    entry = harness.audit.await_args.args[1]
    assert entry.actor_id == actor.user_id
    assert entry.subject_id == target.id
    assert entry.action == "platform_admin.block"
    assert entry.actor_label is None

    await service.set_blocked(
        actor, target.id, blocked=True, proof="123456", reason="repeat", meta=meta
    )
    assert harness.audit.await_count == 1
    await service.set_blocked(
        actor, target.id, blocked=False, proof="123456", reason="appeal accepted", meta=meta
    )
    assert target.suspended_at is None
    assert target.credentials_revoked_at is not None
    assert target.token_version == 4
    assert harness.audit.await_args.args[1].action == "platform_admin.unblock"


@pytest.mark.asyncio
async def test_admin_reset_requests_link_only(harness: SimpleNamespace) -> None:
    actor = harness.actor
    user_id: UUID = harness.target.id
    meta = RequestMeta()
    await harness.service.request_reset(
        actor, user_id, proof="123456", reason="user requested recovery", meta=meta
    )
    harness.auth.request_password_reset_for_user.assert_awaited_once_with(user_id, meta)
    assert harness.target.password_hash is None
    assert harness.audit.await_args.args[1].action == "platform_admin.request_password_reset"


def test_http_lookup_returns_opaque_id_flags_and_counts_only(harness: SimpleNamespace) -> None:
    app = FastAPI()
    app.include_router(router, prefix="/api/v1")
    app.dependency_overrides[current_human] = lambda: harness.actor
    app.dependency_overrides[request_meta] = RequestMeta
    app.state.platform_admin_service = harness.service
    target = harness.target
    with TestClient(app) as client:
        route = "/api/v1/platform-admin"
        unlock = client.post(f"{route}/unlock", json={"proof": "123456"})
        assert unlock.status_code == 200
        assert unlock.headers["cache-control"] == "no-store"
        grant = unlock.json()["read_grant"]
        result = client.post(
            f"{route}/users/lookup", json={"read_grant": grant, "lookup": target.email}
        )
        assert result.status_code == 200
        assert result.headers["cache-control"] == "no-store"
        assert result.json() == {
            "user_id": str(target.id),
            "blocked": False,
            "email_verified": True,
            "workspace_count": 2,
            "connected_account_count": 3,
            "post_count": 4,
            "published_post_count": 5,
        }
        assert target.email not in result.text
