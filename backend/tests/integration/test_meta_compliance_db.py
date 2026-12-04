"""Integration tests for Meta data deletion & deauthorization under PostgreSQL RLS."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
from datetime import UTC, datetime, timedelta
from typing import Any

import pytest
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from sparlby.application.services.meta_compliance_service import (
    InvalidSignedRequest,
    MetaComplianceService,
)
from sparlby.domain.context import WorkspaceContext
from sparlby.domain.value_objects.ids import uuid7
from sparlby.domain.value_objects.platform import AccountStatus, AccountType, Platform
from sparlby.domain.value_objects.publishing import ScheduledState
from sparlby.infrastructure.db.models import (
    AuditLog,
    Notification,
    PostSet,
    PostVariant,
    PostVersion,
    ScheduledPost,
    SocialAccount,
    Workspace,
)
from sparlby.infrastructure.db.session import workspace_transaction


def _b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _sign(payload: dict[str, Any], secret: str) -> str:
    b = _b64url(json.dumps(payload).encode("utf-8"))
    sig = hmac.new(secret.encode("utf-8"), b.encode("ascii"), hashlib.sha256).digest()
    return f"{_b64url(sig)}.{b}"


@pytest.mark.asyncio
async def test_meta_data_deletion_and_deauthorize_rls_end_to_end(
    app_sessionmaker: async_sessionmaker[AsyncSession],
) -> None:
    sessionmaker = app_sessionmaker
    app_secret = "integration-meta-secret"
    svc = MetaComplianceService(
        sessionmaker,
        app_secret=app_secret,
        public_url="https://www.sparlby.com",
        hash_secret="hash-secret-key",
    )

    ws_a = uuid7()
    ws_b = uuid7()
    async with workspace_transaction(sessionmaker, WorkspaceContext(ws_a)) as s:
        s.add(Workspace(id=ws_a, name="WS A", slug=f"ws-a-{ws_a.hex[:6]}"))
    async with workspace_transaction(sessionmaker, WorkspaceContext(ws_b)) as s:
        s.add(Workspace(id=ws_b, name="WS B", slug=f"ws-b-{ws_b.hex[:6]}"))

    fb_a = uuid7()
    ig_a = uuid7()
    li_a = uuid7()
    fb_b = uuid7()
    sp_fb_a = uuid7()
    sp_li_a = uuid7()

    async with workspace_transaction(sessionmaker, WorkspaceContext(ws_a)) as s:
        s.add_all(
            [
                SocialAccount(
                    id=fb_a,
                    workspace_id=ws_a,
                    platform=Platform.FACEBOOK.value,
                    platform_account_id="page-1",
                    external_user_id="meta-u-1",
                    handle="fb_page_1",
                    display_name="FB Page 1",
                    nickname="FB Page 1",
                    account_type=AccountType.PAGE.value,
                    credentials_ct="encrypted-fb-token",
                    granted_scopes=["pages_manage_posts"],
                    status=AccountStatus.ACTIVE.value,
                ),
                SocialAccount(
                    id=ig_a,
                    workspace_id=ws_a,
                    platform=Platform.INSTAGRAM.value,
                    platform_account_id="ig-1",
                    external_user_id="meta-u-1",
                    handle="ig_acct_1",
                    display_name="IG Acct 1",
                    nickname="IG Acct 1",
                    account_type=AccountType.BUSINESS.value,
                    credentials_ct="encrypted-ig-token",
                    granted_scopes=["instagram_content_publish"],
                    status=AccountStatus.ACTIVE.value,
                ),
                SocialAccount(
                    id=li_a,
                    workspace_id=ws_a,
                    platform=Platform.LINKEDIN_MEMBER.value,
                    platform_account_id="li-1",
                    external_user_id="li-u-1",
                    handle="li_member",
                    nickname="LI Member",
                    account_type=AccountType.PERSONAL.value,
                    credentials_ct="encrypted-li-token",
                    status=AccountStatus.ACTIVE.value,
                ),
            ]
        )
        ps_id = uuid7()
        pv_fb = uuid7()
        pver_fb = uuid7()
        pv_li = uuid7()
        pver_li = uuid7()
        s.add(PostSet(id=ps_id, workspace_id=ws_a, title="Test Set", origin="manual"))
        s.add_all(
            [
                PostVariant(
                    id=pv_fb,
                    workspace_id=ws_a,
                    post_set_id=ps_id,
                    social_account_id=fb_a,
                    platform=Platform.FACEBOOK.value,
                    state="scheduled",
                ),
                PostVariant(
                    id=pv_li,
                    workspace_id=ws_a,
                    post_set_id=ps_id,
                    social_account_id=li_a,
                    platform=Platform.LINKEDIN_MEMBER.value,
                    state="scheduled",
                ),
            ]
        )
        s.add_all(
            [
                PostVersion(
                    id=pver_fb,
                    workspace_id=ws_a,
                    post_variant_id=pv_fb,
                    version_no=1,
                    body="Hello FB",
                    content_hash=b"1" * 32,
                    source="human",
                ),
                PostVersion(
                    id=pver_li,
                    workspace_id=ws_a,
                    post_variant_id=pv_li,
                    version_no=1,
                    body="Hello LI",
                    content_hash=b"2" * 32,
                    source="human",
                ),
            ]
        )
        when = datetime.now(UTC) + timedelta(hours=1)
        s.add_all(
            [
                ScheduledPost(
                    id=sp_fb_a,
                    workspace_id=ws_a,
                    post_set_id=ps_id,
                    post_variant_id=pv_fb,
                    post_version_id=pver_fb,
                    social_account_id=fb_a,
                    scheduled_for=when,
                    state=ScheduledState.QUEUED.value,
                    idempotency_key=f"k-{sp_fb_a.hex}",
                ),
                ScheduledPost(
                    id=sp_li_a,
                    workspace_id=ws_a,
                    post_set_id=ps_id,
                    post_variant_id=pv_li,
                    post_version_id=pver_li,
                    social_account_id=li_a,
                    scheduled_for=when,
                    state=ScheduledState.QUEUED.value,
                    idempotency_key=f"k-{sp_li_a.hex}",
                ),
            ]
        )

    async with workspace_transaction(sessionmaker, WorkspaceContext(ws_b)) as s:
        s.add(
            SocialAccount(
                id=fb_b,
                workspace_id=ws_b,
                platform=Platform.FACEBOOK.value,
                platform_account_id="page-b",
                external_user_id="meta-u-2",
                handle="fb_page_b",
                nickname="FB Page B",
                account_type=AccountType.PAGE.value,
                credentials_ct="encrypted-fb-b-token",
                status=AccountStatus.ACTIVE.value,
            )
        )

    # 1. Invalid signature rejected
    with pytest.raises(InvalidSignedRequest):
        await svc.handle_data_deletion(
            _sign({"algorithm": "HMAC-SHA256", "user_id": "meta-u-1"}, "bad")
        )

    # 2. Valid deletion for meta-u-1
    res = await svc.handle_data_deletion(
        _sign({"algorithm": "HMAC-SHA256", "user_id": "meta-u-1"}, app_secret)
    )
    assert res.url.startswith("https://www.sparlby.com/data-deletion/status?code=")
    assert res.confirmation_code

    # Verify WS A Meta accounts & jobs cleared, LinkedIn untouched
    async with workspace_transaction(sessionmaker, WorkspaceContext(ws_a)) as s:
        fb_row = await s.get(SocialAccount, fb_a)
        ig_row = await s.get(SocialAccount, ig_a)
        li_row = await s.get(SocialAccount, li_a)
        assert fb_row is not None
        assert fb_row.credentials_ct is None
        assert fb_row.external_user_id is None
        assert fb_row.status == AccountStatus.DISCONNECTED.value
        assert ig_row is not None
        assert ig_row.credentials_ct is None
        assert ig_row.external_user_id is None
        assert li_row is not None
        assert li_row.credentials_ct == "encrypted-li-token"
        assert li_row.status == AccountStatus.ACTIVE.value

        sp_fb = await s.get(ScheduledPost, sp_fb_a)
        sp_li = await s.get(ScheduledPost, sp_li_a)
        assert sp_fb is not None
        assert sp_fb.state == ScheduledState.CANCELLED.value
        assert sp_li is not None
        assert sp_li.state == ScheduledState.QUEUED.value

        audits = (
            (await s.execute(select(AuditLog).where(AuditLog.action == "meta.data_deletion")))
            .scalars()
            .all()
        )
        assert len(audits) == 2

    # Verify WS B untouched
    async with workspace_transaction(sessionmaker, WorkspaceContext(ws_b)) as s:
        b_row = await s.get(SocialAccount, fb_b)
        assert b_row is not None
        assert b_row.credentials_ct == "encrypted-fb-b-token"

    # 3. Duplicate / idempotent call returns same confirmation code
    res_dup = await svc.handle_data_deletion(
        _sign({"algorithm": "HMAC-SHA256", "user_id": "meta-u-1"}, app_secret)
    )
    assert res_dup.confirmation_code == res.confirmation_code

    # 4. Status lookup returns non-PII summary
    status_view = await svc.get_deletion_status(res.confirmation_code)
    assert status_view is not None
    assert status_view.accounts_affected == 2
    assert status_view.jobs_cancelled == 1
    assert status_view.status == "completed"

    # 5. Unknown user returns valid confirmation code with 0 affected
    res_unknown = await svc.handle_data_deletion(
        _sign({"algorithm": "HMAC-SHA256", "user_id": "meta-unknown"}, app_secret)
    )
    unknown_status = await svc.get_deletion_status(res_unknown.confirmation_code)
    assert unknown_status is not None
    assert unknown_status.accounts_affected == 0

    # 6. Deauthorize for meta-u-2 in WS B
    deauth = await svc.handle_deauthorize(
        _sign({"algorithm": "HMAC-SHA256", "user_id": "meta-u-2"}, app_secret)
    )
    assert deauth.status == "ok"
    async with workspace_transaction(sessionmaker, WorkspaceContext(ws_b)) as s:
        b_row = await s.get(SocialAccount, fb_b)
        assert b_row is not None
        assert b_row.credentials_ct is None
        assert b_row.status == AccountStatus.DISCONNECTED.value
        notifs = (
            (
                await s.execute(
                    select(Notification).where(Notification.kind == "account.deauthorized")
                )
            )
            .scalars()
            .all()
        )
        assert len(notifs) == 1
