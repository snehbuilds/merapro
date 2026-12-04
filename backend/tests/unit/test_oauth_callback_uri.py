"""OAuth return URLs use a public origin when services talk over Docker DNS."""

from typing import cast

import pytest
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from sparlby.application.services.auth_service import AuthService
from sparlby.application.services.oauth_service import OAuthService


@pytest.mark.parametrize(
    ("api_url", "override", "expected_origin"),
    [
        ("http://api:8000/", None, "https://app.example.test"),
        ("https://api.example.test/", None, "https://api.example.test"),
        ("http://api:8000/", "https://api.example.test/api/v1/", "https://api.example.test"),
    ],
)
def test_callback_uri_uses_public_origin(
    monkeypatch: pytest.MonkeyPatch,
    api_url: str,
    override: str | None,
    expected_origin: str,
) -> None:
    if override is None:
        monkeypatch.delenv("MERA_PUBLIC_API_URL", raising=False)
    else:
        monkeypatch.setenv("MERA_PUBLIC_API_URL", override)
    service = OAuthService(
        cast(async_sessionmaker[AsyncSession], None),
        cast(AuthService, None),
        {},
        api_url=api_url,
        public_url="https://app.example.test/",
    )

    assert service.callback_uri("google") == f"{expected_origin}/api/v1/auth/oauth/google/callback"
