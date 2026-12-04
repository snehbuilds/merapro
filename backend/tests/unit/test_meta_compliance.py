"""Unit tests for Meta signed_request validation, MetaConnector, and webhook routes."""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
from datetime import UTC, datetime
from typing import Any
from urllib.parse import parse_qs, urlparse

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from sparlby.api.v1.routers.meta_webhooks import router as meta_webhooks_router
from sparlby.application.services.meta_compliance_service import (
    InvalidSignedRequest,
    MetaAppSecretNotConfigured,
    MetaDeauthorizeResponse,
    MetaDeletionResponse,
    MetaDeletionStatusView,
    parse_signed_request,
)
from sparlby.domain.value_objects.platform import Platform
from sparlby.infrastructure.platforms.connectors import ConnectorError
from sparlby.infrastructure.platforms.oauth_connectors import ClientCredentials, MetaConnector


def _b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def make_signed_request(payload: dict[str, Any], secret: str) -> str:
    payload_b64 = _b64url(json.dumps(payload).encode("utf-8"))
    sig = hmac.new(secret.encode("utf-8"), payload_b64.encode("ascii"), hashlib.sha256).digest()
    return f"{_b64url(sig)}.{payload_b64}"


# ---------------------------------------------------------------------- signed_request parser


def test_parse_signed_request_valid() -> None:
    secret = "super-secret-meta-app"
    sr = make_signed_request(
        {"algorithm": "HMAC-SHA256", "user_id": "123456789", "issued_at": 1700000000},
        secret,
    )
    parsed = parse_signed_request(sr, secret)
    assert parsed.user_id == "123456789"
    assert parsed.issued_at == 1700000000
    assert parsed.algorithm == "HMAC-SHA256"


@pytest.mark.parametrize(
    "bad_sr",
    [
        "",
        "no-dot",
        ".abc",
        "abc.",
        "!!!.abc",
    ],
)
def test_parse_signed_request_malformed(bad_sr: str) -> None:
    with pytest.raises(InvalidSignedRequest):
        parse_signed_request(bad_sr, "secret")


def test_parse_signed_request_bad_signature() -> None:
    sr = make_signed_request({"algorithm": "HMAC-SHA256", "user_id": "u1"}, "right-secret")
    with pytest.raises(InvalidSignedRequest, match="signature"):
        parse_signed_request(sr, "wrong-secret")


def test_parse_signed_request_unsupported_algorithm() -> None:
    sr = make_signed_request({"algorithm": "RSA-SHA256", "user_id": "u1"}, "secret")
    with pytest.raises(InvalidSignedRequest, match="algorithm"):
        parse_signed_request(sr, "secret")


def test_parse_signed_request_missing_user_id() -> None:
    sr = make_signed_request({"algorithm": "HMAC-SHA256"}, "secret")
    with pytest.raises(InvalidSignedRequest, match="user_id"):
        parse_signed_request(sr, "secret")


# ---------------------------------------------------------------------- MetaConnector /me capture


def test_meta_authorization_url_requests_all_scopes_and_rerequests_on_reconnect() -> None:
    connector = MetaConnector(Platform.FACEBOOK, ClientCredentials("1666397675076789", "secret"))
    query = parse_qs(
        urlparse(
            connector.authorization_url(
                state="state",
                code_challenge="challenge",
                redirect_uri="https://api.sparlby.com/callback",
                rerequest=True,
            )
        ).query
    )

    assert query["client_id"] == ["1666397675076789"]
    assert set(query["scope"][0].split(",")) == set(MetaConnector.PAGE_SCOPES)
    assert query["auth_type"] == ["rerequest"]

    instagram_query = parse_qs(
        urlparse(
            MetaConnector(
                Platform.INSTAGRAM, ClientCredentials("1666397675076789", "secret")
            ).authorization_url(
                state="state",
                code_challenge="challenge",
                redirect_uri="https://api.sparlby.com/callback",
            )
        ).query
    )
    assert set(instagram_query["scope"][0].split(",")) == set(MetaConnector.IG_SCOPES)
    assert "auth_type" not in instagram_query


@pytest.mark.asyncio
async def test_meta_connector_uses_user_permissions_and_rejects_another_apps_token() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        if "/debug_token" in str(request.url):
            return httpx.Response(
                200,
                json={
                    "data": {
                        "app_id": "1666397675076789",
                        "scopes": ["pages_show_list", "pages_manage_posts"],
                    }
                },
            )
        if "/me/permissions" in str(request.url):
            return httpx.Response(
                200,
                json={
                    "data": [
                        {"permission": "pages_show_list", "status": "granted"},
                        {"permission": "pages_manage_posts", "status": "granted"},
                        {"permission": "pages_manage_engagement", "status": "declined"},
                    ]
                },
            )
        return httpx.Response(404)

    connector = MetaConnector(
        Platform.FACEBOOK,
        ClientCredentials("1666397675076789", "secret"),
        transport=httpx.MockTransport(handler),
    )
    scopes = await connector._granted_scopes("user-token", {})
    assert scopes == ["pages_manage_posts", "pages_show_list"]

    wrong_app = MetaConnector(
        Platform.FACEBOOK,
        ClientCredentials("1666397675076789", "secret"),
        transport=httpx.MockTransport(
            lambda _: httpx.Response(200, json={"data": {"app_id": "different-app"}})
        ),
    )
    with pytest.raises(ConnectorError, match="different app"):
        await wrong_app._granted_scopes("user-token", {})


@pytest.mark.asyncio
async def test_meta_connector_captures_app_scoped_user_id() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        url = str(request.url)
        if "/debug_token" in url:
            return httpx.Response(
                200,
                json={
                    "data": {
                        "scopes": ["pages_show_list", "pages_manage_engagement", "read_insights"]
                    }
                },
            )
        if "/oauth/access_token" in url and "fb_exchange_token" not in url:
            return httpx.Response(200, json={"access_token": "short-tok"})
        if "/oauth/access_token" in url and "fb_exchange_token" in url:
            return httpx.Response(200, json={"access_token": "long-user-tok"})
        if "/me/accounts" in url:
            return httpx.Response(
                200,
                json={
                    "data": [
                        {
                            "id": "page_1",
                            "name": "Sparlby Page",
                            "username": "sparlby",
                            "access_token": "page-tok",
                            "instagram_business_account": {
                                "id": "ig_1",
                                "username": "sparlby_ig",
                                "name": "Sparlby IG",
                            },
                        }
                    ]
                },
            )
        if "/me?" in url:
            return httpx.Response(200, json={"id": "meta_user_99"})
        return httpx.Response(404)

    transport = httpx.MockTransport(handler)
    fb = MetaConnector(
        Platform.FACEBOOK, ClientCredentials("app-id", "app-secret"), transport=transport
    )
    fb_id = await fb.exchange(code="c1", code_verifier="v1", redirect_uri="https://x/cb")
    assert fb_id.external_user_id == "meta_user_99"
    assert fb_id.platform_account_id == "page_1"
    assert fb_id.granted_scopes == ["pages_manage_engagement", "pages_show_list", "read_insights"]

    ig = MetaConnector(
        Platform.INSTAGRAM, ClientCredentials("app-id", "app-secret"), transport=transport
    )
    ig_id = await ig.exchange(code="c1", code_verifier="v1", redirect_uri="https://x/cb")
    assert ig_id.external_user_id == "meta_user_99"
    assert ig_id.platform_account_id == "ig_1"


# ---------------------------------------------------------------------- Webhook router tests


class _FakeMetaComplianceService:
    def __init__(self, secret: str | None = "meta-secret") -> None:  # noqa: S107
        self.secret = secret
        self.seen_users: dict[str, str] = {}
        self.records: dict[str, MetaDeletionStatusView] = {}

    async def handle_data_deletion(self, signed_request: str) -> MetaDeletionResponse:
        if not self.secret:
            raise MetaAppSecretNotConfigured("META_APP_SECRET is not configured.")
        parsed = parse_signed_request(signed_request, self.secret)
        if parsed.user_id in self.seen_users:
            code = self.seen_users[parsed.user_id]
        else:
            code = f"code-{len(self.seen_users) + 1:04d}"
            self.seen_users[parsed.user_id] = code
            now = datetime.now(UTC)
            self.records[code] = MetaDeletionStatusView(
                confirmation_code=code,
                request_type="data_deletion",
                status="completed",
                accounts_affected=1 if parsed.user_id == "known-user" else 0,
                jobs_cancelled=2 if parsed.user_id == "known-user" else 0,
                requested_at=now,
                completed_at=now,
            )
        return MetaDeletionResponse(
            url=f"https://www.sparlby.com/data-deletion/status?code={code}",
            confirmation_code=code,
        )

    async def handle_deauthorize(self, signed_request: str) -> MetaDeauthorizeResponse:
        if not self.secret:
            raise MetaAppSecretNotConfigured("META_APP_SECRET is not configured.")
        parse_signed_request(signed_request, self.secret)
        return MetaDeauthorizeResponse(status="ok", confirmation_code="deauth-0001")

    async def get_deletion_status(self, confirmation_code: str) -> MetaDeletionStatusView | None:
        return self.records.get(confirmation_code)


def _make_client(secret: str | None = "meta-secret") -> TestClient:  # noqa: S107
    app = FastAPI()
    app.state.meta_compliance_service = _FakeMetaComplianceService(secret=secret)
    app.include_router(meta_webhooks_router)
    app.include_router(meta_webhooks_router, prefix="/api/v1")
    return TestClient(app)


def test_webhook_data_deletion_valid_duplicate_unknown_and_invalid() -> None:
    client = _make_client("meta-secret")

    # Valid known user (form-encoded, Meta standard)
    sr_known = make_signed_request(
        {"algorithm": "HMAC-SHA256", "user_id": "known-user"}, "meta-secret"
    )
    res1 = client.post("/webhooks/meta/data-deletion", data={"signed_request": sr_known})
    assert res1.status_code == 200
    body1 = res1.json()
    assert body1["confirmation_code"] == "code-0001"
    assert body1["url"] == "https://www.sparlby.com/data-deletion/status?code=code-0001"

    # Duplicate / idempotent request returns same confirmation_code
    res_dup = client.post("/api/v1/webhooks/meta/data-deletion", json={"signed_request": sr_known})
    assert res_dup.status_code == 200
    assert res_dup.json() == body1

    # Unknown user still succeeds with confirmation code and 0 affected
    sr_unknown = make_signed_request(
        {"algorithm": "HMAC-SHA256", "user_id": "unknown-user"}, "meta-secret"
    )
    res_unknown = client.post("/webhooks/meta/data-deletion", data={"signed_request": sr_unknown})
    assert res_unknown.status_code == 200
    unknown_code = res_unknown.json()["confirmation_code"]

    # Status endpoint returns non-PII summary
    st1 = client.get(f"/webhooks/meta/data-deletion/status?code={body1['confirmation_code']}")
    assert st1.status_code == 200
    assert st1.json()["accounts_affected"] == 1
    assert st1.json()["jobs_cancelled"] == 2
    assert "known-user" not in st1.text

    st_unknown = client.get(f"/webhooks/meta/data-deletion/status?code={unknown_code}")
    assert st_unknown.status_code == 200
    assert st_unknown.json()["accounts_affected"] == 0

    st_missing = client.get("/webhooks/meta/data-deletion/status?code=does-not-exist")
    assert st_missing.status_code == 404

    # Invalid signature -> 400
    sr_bad = make_signed_request(
        {"algorithm": "HMAC-SHA256", "user_id": "known-user"}, "wrong-secret"
    )
    res_bad = client.post("/webhooks/meta/data-deletion", data={"signed_request": sr_bad})
    assert res_bad.status_code == 400

    # Missing signed_request -> 400
    res_empty = client.post("/webhooks/meta/data-deletion", data={})
    assert res_empty.status_code == 400


def test_webhook_deauthorize_and_unconfigured_secret() -> None:
    client = _make_client("meta-secret")
    sr = make_signed_request({"algorithm": "HMAC-SHA256", "user_id": "u-1"}, "meta-secret")
    res = client.post("/webhooks/meta/deauthorize", data={"signed_request": sr})
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    unconfigured = _make_client(secret=None)
    res_503 = unconfigured.post("/webhooks/meta/data-deletion", data={"signed_request": sr})
    assert res_503.status_code == 503
