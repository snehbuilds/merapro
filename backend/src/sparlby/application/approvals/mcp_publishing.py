"""Version-bound publishing delegated by the workspace to a single API key."""

from __future__ import annotations

import uuid
from dataclasses import replace
from datetime import datetime
from typing import Any, Final

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from sparlby.application import second_factor
from sparlby.application.approvals import core
from sparlby.application.context import ApiKeyGrant, AuthenticatedUser, RequestMeta
from sparlby.application.errors import WorkspaceNotFound
from sparlby.application.services.principals import acting_user, load_user_principal
from sparlby.config import get_settings
from sparlby.domain.errors import PermissionDenied
from sparlby.domain.policies import rbac
from sparlby.domain.policies.rbac import Permission
from sparlby.domain.principal import Principal
from sparlby.domain.state_machines.approval import NoCommonApprover, Quorum, strictest
from sparlby.domain.value_objects.platform import AccountStatus, Platform
from sparlby.infrastructure.db.models import (
    ApiKey,
    ApprovalRequest,
    PostVariant,
    SocialAccount,
    User,
    Workspace,
)

SNAPSHOT_KEY: Final = "mcp_direct_publish"
DECISION_PREFIX: Final = "mcp_api_key:"


def _enabled(key: ApiKey, now: datetime) -> bool:
    return (
        key.mcp_direct_publish_since is not None
        and key.revoked_at is None
        and (key.expires_at is None or key.expires_at > now)
        and rbac.MCP_DIRECT_PUBLISH_SCOPES.issubset(key.scopes)
    )


async def submission_key(
    s: AsyncSession, user: AuthenticatedUser, meta: RequestMeta, now: datetime
) -> ApiKey | None:
    if meta.surface != "mcp" or user.api_key is None:
        return None
    key = await s.scalar(
        select(ApiKey)
        .where(ApiKey.id == user.api_key.api_key_id, ApiKey.mcp_direct_publish_since.is_not(None))
        .with_for_update()
    )
    return (
        key if key is not None and key.created_by == user.user_id and _enabled(key, now) else None
    )


async def eligible(
    s: AsyncSession, principal: Principal, req: ApprovalRequest, variant: PostVariant
) -> bool:
    policy = req.policy_snapshot["variants"][str(variant.id)]
    if (
        variant.platform == Platform.YOUTUBE
        or policy["required"] != 1
        or policy["quorum"] != Quorum.ANY_OF.value
        or policy["approvers"] is not None
    ):
        return False
    account = await s.get(SocialAccount, variant.social_account_id)
    if account is None or account.status != AccountStatus.ACTIVE.value:
        return False
    if account.account_type in second_factor.COMPANY_ACCOUNT_TYPES:
        workspace = await s.get(Workspace, req.workspace_id)
        if second_factor.required(workspace, "company_page_approve"):
            return False
    groups = await core.account_groups(s, account.id)
    for group_id in [None, *groups]:
        try:
            rbac.require(
                principal,
                Permission.PUBLISH,
                req.workspace_id,
                social_account_id=account.id,
                account_group_id=group_id,
            )
        except PermissionDenied:
            continue
        return True
    return False


async def still_permitted(
    s: AsyncSession,
    req: ApprovalRequest,
    variant: PostVariant,
    authorization: dict[str, Any],
    now: datetime,
) -> bool:
    key = await s.get(ApiKey, uuid.UUID(authorization["key_id"]))
    if (
        key is None
        or key.workspace_id != req.workspace_id
        or key.created_by != req.requested_by_user_id
        or not _enabled(key, now)
        or key.mcp_direct_publish_since is None
        or key.mcp_direct_publish_since.isoformat() != authorization["enabled_since"]
    ):
        return False
    creator = await s.get(User, key.created_by)
    if (
        creator is None
        or creator.deleted_at is not None
        or creator.suspended_at is not None
        or (
            creator.credentials_revoked_at is not None
            and key.created_at <= creator.credentials_revoked_at
        )
    ):
        return False
    user = replace(
        acting_user(creator, mfa_enforced=get_settings().mfa_enforced),
        api_key=ApiKeyGrant(key.id, key.workspace_id, frozenset(key.scopes)),
    )
    try:
        principal = await load_user_principal(s, user, req.workspace_id)
        policy = strictest(await core.policy_rules(s, variant))
    except (WorkspaceNotFound, NoCommonApprover):
        return False
    return (
        policy.required == 1
        and policy.quorum == Quorum.ANY_OF
        and policy.approvers is None
        and await eligible(s, principal, req, variant)
    )
