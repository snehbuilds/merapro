"""Unit tests for Publisher persistence ordering, error isolation, and stale recovery."""

from __future__ import annotations

import uuid
from contextlib import asynccontextmanager
from datetime import UTC, datetime, timedelta
from typing import Any
from unittest.mock import AsyncMock

import pytest

from sparlby.application.publishing import publisher as pub_mod
from sparlby.application.publishing.publisher import Publisher, _Prepared
from sparlby.domain.ports.platform_adapter import PublishPayload, PublishResult
from sparlby.domain.value_objects.posts import VariantState
from sparlby.domain.value_objects.publishing import MAX_PUBLISH_ATTEMPTS, ScheduledState
from sparlby.infrastructure.db.models import (
    PostVariant,
    PostVersion,
    PublishedComment,
    PublishedPost,
    ScheduledPost,
)


class _FakeSession:
    def __init__(self, store: dict[tuple[type[Any], uuid.UUID], Any]) -> None:
        self.store = store
        self.added: list[Any] = []
        self.flushed_batches: list[list[Any]] = []
        self.committed = False
        self.rolled_back = False
        self.fail_on_add_type: type[Any] | None = None
        self.scalar_result: Any = None
        self.execute_scalars: list[Any] = []

    def add(self, obj: Any) -> None:
        if self.fail_on_add_type is not None and isinstance(obj, self.fail_on_add_type):
            raise RuntimeError("simulated comment insert failure")
        self.added.append(obj)

    async def flush(self) -> None:
        self.flushed_batches.append(list(self.added))
        for obj in self.added:
            obj_id = getattr(obj, "id", None)
            if obj_id is not None:
                self.store[(type(obj), obj_id)] = obj

    async def get(self, model: type[Any], key: uuid.UUID, **_kwargs: Any) -> Any:
        return self.store.get((model, key))

    async def scalar(self, _stmt: Any) -> Any:
        return self.scalar_result

    async def execute(self, _stmt: Any) -> Any:
        vals = list(self.execute_scalars)

        class _Res:
            def scalars(self) -> list[Any]:
                return vals

        return _Res()


def _make_publisher(deferrer: Any = None) -> Publisher:
    return Publisher(
        sm=None,  # type: ignore[arg-type]
        adapters={},
        key_provider=None,  # type: ignore[arg-type]
        store=None,  # type: ignore[arg-type]
        deferrer=deferrer,
    )


def _make_prepared(ws: uuid.UUID, sp_id: uuid.UUID, acct_id: uuid.UUID) -> _Prepared:
    return _Prepared(
        sp_id=sp_id,
        workspace_id=ws,
        account_id=acct_id,
        platform="linkedin_member",
        credentials={"token": "x"},
        payload=PublishPayload(
            platform="linkedin_member",
            platform_account_id="li-1",
            account_type="personal",
            body="Hello world",
            thread_parts=None,
            hashtags=[],
            link_url=None,
            link_placement="first_comment",
            media=[],
            idempotency_key="idem-1",
            first_comment="First comment text",
        ),
        attempt=1,
        created_at=datetime.now(UTC),
    )


def _seed_post(
    store: dict[tuple[type[Any], uuid.UUID], Any],
    ws: uuid.UUID,
    *,
    first_comment: str | None = "First comment text",
    state: str = ScheduledState.PUBLISHING.value,
    attempt_count: int = 1,
    updated_at: datetime | None = None,
) -> tuple[ScheduledPost, PostVariant, PostVersion]:
    sp_id = uuid.uuid4()
    ps_id = uuid.uuid4()
    var_id = uuid.uuid4()
    ver_id = uuid.uuid4()
    acct_id = uuid.uuid4()
    sp = ScheduledPost(
        id=sp_id,
        workspace_id=ws,
        post_set_id=ps_id,
        post_variant_id=var_id,
        post_version_id=ver_id,
        social_account_id=acct_id,
        scheduled_for=datetime.now(UTC),
        state=state,
        idempotency_key=f"key-{sp_id}",
        attempt_count=attempt_count,
        updated_at=updated_at or datetime.now(UTC),
    )
    variant = PostVariant(
        id=var_id,
        workspace_id=ws,
        post_set_id=ps_id,
        social_account_id=acct_id,
        platform="linkedin_member",
        state=VariantState.PUBLISHING.value,
    )
    version = PostVersion(
        id=ver_id,
        workspace_id=ws,
        post_variant_id=var_id,
        version_no=1,
        body="Hello world",
        hashtags=[],
        media=[],
        first_comment=first_comment,
        content_hash=b"hash",
    )
    store[(ScheduledPost, sp_id)] = sp
    store[(PostVariant, var_id)] = variant
    store[(PostVersion, ver_id)] = version
    return sp, variant, version


async def test_succeed_commits_published_post_before_inserting_comment(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    ws = uuid.uuid4()
    store: dict[tuple[type[Any], uuid.UUID], Any] = {}
    sp, variant, _ = _seed_post(store, ws)
    sessions: list[_FakeSession] = []

    @asynccontextmanager
    async def fake_ws_tx(_sm: Any, _ctx: Any) -> Any:
        sess = _FakeSession(store)
        sessions.append(sess)
        try:
            yield sess
            sess.committed = True
        except Exception:
            sess.rolled_back = True
            raise

    monkeypatch.setattr(pub_mod, "workspace_transaction", fake_ws_tx)
    monkeypatch.setattr(pub_mod, "record", AsyncMock())
    monkeypatch.setattr(pub_mod, "emit", AsyncMock())
    monkeypatch.setattr(pub_mod, "_via_autopilot", AsyncMock(return_value=False))

    deferrer = AsyncMock()
    deferrer.defer = AsyncMock(return_value=True)
    pub = _make_publisher(deferrer=deferrer)
    monkeypatch.setattr(pub, "_after_terminal", AsyncMock(return_value=None))

    outcome = await pub._succeed(
        _make_prepared(ws, sp.id, sp.social_account_id),
        PublishResult(platform_post_id="urn:li:share:1", permalink="https://li.example/1"),
        datetime.now(UTC),
    )

    assert outcome == "published"
    # Two separate committed transactions: first PublishedPost, second PublishedComment.
    assert len(sessions) == 2
    assert sessions[0].committed is True
    assert sessions[1].committed is True
    assert any(isinstance(o, PublishedPost) for o in sessions[0].added)
    assert not any(isinstance(o, PublishedComment) for o in sessions[0].added)
    assert any(isinstance(o, PublishedComment) for o in sessions[1].added)
    assert sp.state == ScheduledState.PUBLISHED.value
    assert variant.state == VariantState.PUBLISHED.value
    deferrer.defer.assert_awaited_once()


async def test_succeed_keeps_published_post_if_comment_insert_fails(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    ws = uuid.uuid4()
    store: dict[tuple[type[Any], uuid.UUID], Any] = {}
    sp, variant, _ = _seed_post(store, ws)
    sessions: list[_FakeSession] = []

    @asynccontextmanager
    async def fake_ws_tx(_sm: Any, _ctx: Any) -> Any:
        sess = _FakeSession(store)
        if len(sessions) == 1:
            sess.fail_on_add_type = PublishedComment
        sessions.append(sess)
        try:
            yield sess
            sess.committed = True
        except Exception:
            sess.rolled_back = True
            raise

    monkeypatch.setattr(pub_mod, "workspace_transaction", fake_ws_tx)
    monkeypatch.setattr(pub_mod, "record", AsyncMock())
    monkeypatch.setattr(pub_mod, "emit", AsyncMock())
    monkeypatch.setattr(pub_mod, "_via_autopilot", AsyncMock(return_value=False))

    deferrer = AsyncMock()
    pub = _make_publisher(deferrer=deferrer)
    monkeypatch.setattr(pub, "_after_terminal", AsyncMock(return_value=None))

    outcome = await pub._succeed(
        _make_prepared(ws, sp.id, sp.social_account_id),
        PublishResult(platform_post_id="urn:li:share:1", permalink="https://li.example/1"),
        datetime.now(UTC),
    )

    assert outcome == "published"
    assert sessions[0].committed is True
    assert sessions[1].rolled_back is True
    assert sp.state == ScheduledState.PUBLISHED.value
    assert variant.state == VariantState.PUBLISHED.value
    deferrer.defer.assert_not_called()


async def test_publish_records_error_when_succeed_raises(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    ws = uuid.uuid4()
    sp_id = uuid.uuid4()
    acct_id = uuid.uuid4()
    prepared = _make_prepared(ws, sp_id, acct_id)

    adapter = AsyncMock()
    adapter.publish = AsyncMock(
        return_value=PublishResult(platform_post_id="urn:li:share:1", permalink=None)
    )
    pub = Publisher(
        sm=None,  # type: ignore[arg-type]
        adapters={"linkedin_member": adapter},
        key_provider=None,  # type: ignore[arg-type]
        store=None,  # type: ignore[arg-type]
    )
    monkeypatch.setattr(pub, "_prepare", AsyncMock(return_value=prepared))
    monkeypatch.setattr(pub, "_capture", AsyncMock())
    monkeypatch.setattr(pub, "_succeed", AsyncMock(side_effect=RuntimeError("db boom")))
    fail_mock = AsyncMock(return_value="retrying")
    monkeypatch.setattr(pub, "_fail", fail_mock)

    with pytest.raises(RuntimeError, match="db boom"):
        await pub.publish(ws, sp_id, now=datetime.now(UTC))

    fail_mock.assert_awaited_once()
    args, kwargs = fail_mock.call_args
    assert args[0] == prepared
    assert "db boom" in args[1].message
    assert kwargs["permanent"] is False


async def test_recover_stale_reconciles_existing_post_and_retries_missing(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    ws = uuid.uuid4()
    now = datetime.now(UTC)
    stale_time = now - timedelta(minutes=20)
    store: dict[tuple[type[Any], uuid.UUID], Any] = {}

    sp_done, var_done, _ = _seed_post(store, ws, attempt_count=1, updated_at=stale_time)
    sp_retry, var_retry, _ = _seed_post(store, ws, attempt_count=1, updated_at=stale_time)
    sp_dead, _, _ = _seed_post(
        store, ws, attempt_count=MAX_PUBLISH_ATTEMPTS, updated_at=stale_time
    )

    existing_pp = PublishedPost(
        id=uuid.uuid4(),
        workspace_id=ws,
        post_set_id=sp_done.post_set_id,
        scheduled_post_id=sp_done.id,
        post_variant_id=var_done.id,
        post_version_id=sp_done.post_version_id,
        social_account_id=sp_done.social_account_id,
        platform="linkedin_member",
        platform_post_id="urn:li:share:99",
        content_hash=b"hash",
        via_autopilot=False,
        published_at=stale_time,
    )

    @asynccontextmanager
    async def fake_scan_tx(_sm: Any) -> Any:
        sess = _FakeSession(store)
        sess.execute_scalars = [ws]
        yield sess

    call_idx = 0

    @asynccontextmanager
    async def fake_ws_tx(_sm: Any, _ctx: Any) -> Any:
        nonlocal call_idx
        call_idx += 1

        class _RecoverySession(_FakeSession):
            async def scalar(self, stmt: Any) -> Any:
                # Return existing_pp only when checking sp_done.id
                if sp_done.id in stmt.compile().params.values():
                    return existing_pp
                return None

        sess = _RecoverySession(store)
        sess.execute_scalars = [sp_done.id, sp_retry.id, sp_dead.id]
        yield sess

    monkeypatch.setattr(pub_mod, "system_scan_transaction", fake_scan_tx)
    monkeypatch.setattr(pub_mod, "workspace_transaction", fake_ws_tx)

    pub = _make_publisher()
    monkeypatch.setattr(pub, "_after_terminal", AsyncMock(return_value=None))
    dead_letter_mock = AsyncMock()
    monkeypatch.setattr(pub, "_dead_letter", dead_letter_mock)

    recovered = await pub.recover_stale(now=now)

    assert recovered == 3
    assert sp_done.state == ScheduledState.PUBLISHED.value
    assert var_done.state == VariantState.PUBLISHED.value
    assert sp_retry.state == ScheduledState.FAILED.value
    assert sp_retry.next_attempt_at == now
    assert sp_retry.last_error is not None
    assert var_retry.state == VariantState.SCHEDULED.value
    dead_letter_mock.assert_awaited_once()
