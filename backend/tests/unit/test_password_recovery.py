"""Password recovery's transactional behavior, without SMTP or a real database."""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import UTC, datetime, timedelta
from typing import Any, cast
from unittest.mock import AsyncMock, Mock

import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from sparlby.application.context import RequestMeta
from sparlby.application.errors import InvalidInput
from sparlby.application.services import auth_service
from sparlby.application.services.auth_service import AuthService
from sparlby.domain.value_objects.ids import uuid7
from sparlby.infrastructure.crypto import api_keys
from sparlby.infrastructure.db.models.identity import User
from sparlby.infrastructure.db.models.password_reset import PasswordReset
from sparlby.infrastructure.notify.capture import CapturingNotifier

NOW = datetime.now(UTC)
META = RequestMeta()
TEST_PASSWORD = "Pineapple River 63955"


def _service(
    monkeypatch: pytest.MonkeyPatch, row: PasswordReset | None, user: User | None
) -> tuple[AuthService, CapturingNotifier, Mock]:
    notifier = CapturingNotifier()
    new = row if row is not None else user
    session = Mock()
    session.execute = AsyncMock(return_value=Mock(scalar_one_or_none=Mock(return_value=new)))
    session.get = AsyncMock(return_value=user)

    @asynccontextmanager
    async def transaction(*_a: Any) -> AsyncIterator[Mock]:
        yield session

    monkeypatch.setattr(auth_service, "global_transaction", transaction)
    monkeypatch.setattr(auth_service, "record", AsyncMock())
    return (
        AuthService(
            cast(async_sessionmaker[AsyncSession], None),
            secret="test",
            rate_limit=False,
            notifier=notifier,
            public_url="https://sparlby.com",
        ),
        notifier,
        session,
    )


def _user() -> User:
    return User(
        id=uuid7(),
        email="user@example.com",
        display_name="User",
        password_hash="old",
        token_version=1,
        mfa_enabled_at=NOW,
    )


@pytest.mark.parametrize("scenario", ["eligible", "missing", "provider_only", "blocked"])
async def test_reset_request_is_generic_and_hashes_the_token(
    monkeypatch: pytest.MonkeyPatch, scenario: str
) -> None:
    user = _user()
    if scenario == "provider_only":
        user.password_hash = None
    elif scenario == "blocked":
        user.suspended_at = NOW
    service, notifier, session = _service(
        monkeypatch, None, None if scenario == "missing" else user
    )

    assert await service.request_password_reset(" USER@example.com ", META) is None
    if scenario != "eligible":
        assert not notifier.sent
        session.add.assert_not_called()
        return

    assert len(notifier.sent) == 1
    message = notifier.sent[0]
    url = next(line for line in message.text.splitlines() if line.startswith("https://"))
    raw = url.partition("#token=")[2]
    assert raw
    assert message.to == user.email
    row = session.add.call_args.args[0]
    assert row.token_hash == api_keys.hash_key(raw)
    assert row.expires_at - row.created_at == timedelta(minutes=30)


async def test_reset_is_single_use_revokes_sessions_and_preserves_mfa(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    user = _user()
    row = PasswordReset(
        id=uuid7(),
        user_id=user.id,
        email=user.email,
        token_hash=api_keys.hash_key("test-token"),
        expires_at=NOW + timedelta(minutes=5),
        created_at=NOW,
    )
    service, _, session = _service(monkeypatch, row, user)
    hash_password = AsyncMock(return_value="new")
    monkeypatch.setattr(auth_service.passwords, "hash_password_async", hash_password)

    await service.reset_password("test-token", TEST_PASSWORD, META)
    assert row.used_at is not None
    assert user.password_hash == "new"
    assert user.token_version == 2
    assert user.credentials_revoked_at == row.used_at
    assert user.mfa_enabled_at == NOW
    assert session.execute.await_args.args[0].table.name == "refresh_token"

    with pytest.raises(InvalidInput):
        await service.reset_password("test-token", TEST_PASSWORD, META)
    hash_password.assert_awaited_once()


@pytest.mark.parametrize(
    "reason", ["old_link", "email_changed", "blocked", "expired", "provider_only"]
)
def test_ineligible_reset_is_rejected(reason: str) -> None:
    user = _user()
    row = PasswordReset(
        id=uuid7(),
        user_id=user.id,
        email=user.email,
        token_hash="hash",
        expires_at=NOW + timedelta(minutes=5),
        created_at=NOW - timedelta(minutes=5),
    )
    if reason == "old_link":
        user.credentials_revoked_at = NOW
    elif reason == "email_changed":
        user.email = "different@example.com"
    elif reason == "blocked":
        user.suspended_at = NOW
    elif reason == "expired":
        row.expires_at = NOW
    else:
        user.password_hash = None
    assert not AuthService._reset_eligible(user, row, NOW)
