"""Meta Platform compliance webhooks (Data Deletion Callback & Deauthorize Callback)."""

from __future__ import annotations

from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel

from sparlby.application.services.meta_compliance_service import (
    InvalidSignedRequest,
    MetaAppSecretNotConfigured,
    MetaComplianceService,
)

router = APIRouter(tags=["webhooks"])


def meta_compliance_service(request: Request) -> MetaComplianceService:
    svc: MetaComplianceService = request.app.state.meta_compliance_service
    return svc


MetaCompliance = Annotated[MetaComplianceService, Depends(meta_compliance_service)]


class MetaDeletionOut(BaseModel):
    url: str
    confirmation_code: str


class MetaDeauthorizeOut(BaseModel):
    status: str
    confirmation_code: str


class MetaDeletionStatusOut(BaseModel):
    confirmation_code: str
    request_type: str
    status: str
    accounts_affected: int
    jobs_cancelled: int
    requested_at: datetime
    completed_at: datetime | None


async def _extract_signed_request(request: Request) -> str:
    content_type = (request.headers.get("content-type") or "").lower()
    if "application/json" in content_type:
        try:
            body = await request.json()
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid JSON body."
            ) from exc
        if isinstance(body, dict) and isinstance(body.get("signed_request"), str):
            return str(body["signed_request"])
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Missing signed_request."
        )

    try:
        form = await request.form()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid form body."
        ) from exc
    sr = form.get("signed_request")
    if isinstance(sr, str) and sr.strip():
        return sr
    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Missing signed_request.")


@router.post("/webhooks/meta/data-deletion", response_model=MetaDeletionOut)
async def meta_data_deletion(request: Request, svc: MetaCompliance) -> MetaDeletionOut:
    """Meta Data Deletion Callback: validates signed_request, deletes Meta data."""
    signed_request = await _extract_signed_request(request)
    try:
        result = await svc.handle_data_deletion(signed_request)
    except InvalidSignedRequest as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except MetaAppSecretNotConfigured as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
    return MetaDeletionOut(url=result.url, confirmation_code=result.confirmation_code)


@router.get("/webhooks/meta/data-deletion/status", response_model=MetaDeletionStatusOut)
async def meta_data_deletion_status(
    svc: MetaCompliance,
    code: str = Query(..., min_length=6, max_length=128),
) -> MetaDeletionStatusOut:
    """Public deletion status lookup by confirmation_code (exposes no personal information)."""
    view = await svc.get_deletion_status(code)
    if view is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Deletion request not found."
        )
    return MetaDeletionStatusOut(
        confirmation_code=view.confirmation_code,
        request_type=view.request_type,
        status=view.status,
        accounts_affected=view.accounts_affected,
        jobs_cancelled=view.jobs_cancelled,
        requested_at=view.requested_at,
        completed_at=view.completed_at,
    )


@router.post("/webhooks/meta/deauthorize", response_model=MetaDeauthorizeOut)
async def meta_deauthorize(request: Request, svc: MetaCompliance) -> MetaDeauthorizeOut:
    """Meta Deauthorize Callback: revokes credentials and disconnects Meta accounts."""
    signed_request = await _extract_signed_request(request)
    try:
        result = await svc.handle_deauthorize(signed_request)
    except InvalidSignedRequest as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc
    except MetaAppSecretNotConfigured as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE, detail=str(exc)
        ) from exc
    return MetaDeauthorizeOut(status=result.status, confirmation_code=result.confirmation_code)
