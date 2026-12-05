"""Server-protected, aggregate-only platform admin API (not workspace RBAC)."""

from __future__ import annotations

import uuid
from dataclasses import asdict
from typing import Annotated

from fastapi import APIRouter, Depends, Request, Response, status
from pydantic import BaseModel, ConfigDict, Field, SecretStr

from sparlby.api.deps import HumanUser, Meta
from sparlby.application.services.platform_admin import (
    READ_GRANT_TTL_SECONDS,
    PlatformAdminService,
)

router = APIRouter(prefix="/platform-admin", tags=["platform-admin"])


def _service(request: Request) -> PlatformAdminService:
    service: PlatformAdminService = request.app.state.platform_admin_service
    return service


PlatformAdmin = Annotated[PlatformAdminService, Depends(_service)]


class ProofIn(BaseModel):
    model_config = ConfigDict(extra="forbid", hide_input_in_errors=True)
    proof: SecretStr = Field(min_length=6, max_length=6)


class UnlockOut(BaseModel):
    read_grant: str
    expires_in: int


class ReadIn(BaseModel):
    model_config = ConfigDict(extra="forbid", hide_input_in_errors=True)
    read_grant: SecretStr = Field(min_length=20, max_length=2048)


class LookupIn(ReadIn):
    lookup: str = Field(min_length=1, max_length=254)


class ActionIn(ProofIn):
    reason: str = Field(min_length=1, max_length=256, pattern=r"\S")


class UsageOut(BaseModel):
    workspace_count: int
    connected_account_count: int
    post_count: int
    published_post_count: int


class OverviewOut(UsageOut):
    user_count: int
    blocked_user_count: int
    verified_user_count: int


class LookupOut(UsageOut):
    user_id: uuid.UUID
    blocked: bool
    email_verified: bool


@router.post("/unlock", response_model=UnlockOut)
async def platform_admin_unlock(
    body: ProofIn, response: Response, actor: HumanUser, service: PlatformAdmin, meta: Meta
) -> UnlockOut:
    response.headers["Cache-Control"] = "no-store"
    grant = await service.unlock(actor, body.proof.get_secret_value(), meta)
    return UnlockOut(read_grant=grant, expires_in=READ_GRANT_TTL_SECONDS)


@router.post("/overview", response_model=OverviewOut)
async def platform_admin_overview(
    body: ReadIn, response: Response, actor: HumanUser, service: PlatformAdmin
) -> OverviewOut:
    response.headers["Cache-Control"] = "no-store"
    result = await service.overview(actor, body.read_grant.get_secret_value())
    return OverviewOut(
        user_count=result.user_count,
        blocked_user_count=result.blocked_user_count,
        verified_user_count=result.verified_user_count,
        **asdict(result.usage),
    )


@router.post("/users/lookup", response_model=LookupOut)
async def platform_admin_lookup(
    body: LookupIn, response: Response, actor: HumanUser, service: PlatformAdmin
) -> LookupOut:
    response.headers["Cache-Control"] = "no-store"
    result = await service.lookup(actor, body.read_grant.get_secret_value(), body.lookup)
    return LookupOut(
        user_id=result.user_id,
        blocked=result.blocked,
        email_verified=result.email_verified,
        **asdict(result.usage),
    )


@router.post("/users/{user_id}/block", status_code=status.HTTP_204_NO_CONTENT)
async def platform_admin_block(
    user_id: uuid.UUID, body: ActionIn, actor: HumanUser, service: PlatformAdmin, meta: Meta
) -> Response:
    await service.set_blocked(
        actor,
        user_id,
        blocked=True,
        proof=body.proof.get_secret_value(),
        reason=body.reason.strip(),
        meta=meta,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT, headers={"Cache-Control": "no-store"})


@router.post("/users/{user_id}/unblock", status_code=status.HTTP_204_NO_CONTENT)
async def platform_admin_unblock(
    user_id: uuid.UUID, body: ActionIn, actor: HumanUser, service: PlatformAdmin, meta: Meta
) -> Response:
    await service.set_blocked(
        actor,
        user_id,
        blocked=False,
        proof=body.proof.get_secret_value(),
        reason=body.reason.strip(),
        meta=meta,
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT, headers={"Cache-Control": "no-store"})


@router.post("/users/{user_id}/request-password-reset", status_code=status.HTTP_204_NO_CONTENT)
async def platform_admin_request_password_reset(
    user_id: uuid.UUID, body: ActionIn, actor: HumanUser, service: PlatformAdmin, meta: Meta
) -> Response:
    await service.request_reset(
        actor, user_id, proof=body.proof.get_secret_value(), reason=body.reason.strip(), meta=meta
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT, headers={"Cache-Control": "no-store"})
