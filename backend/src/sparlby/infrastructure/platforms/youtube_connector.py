"""Google OAuth is separate from Sparlby sign-in. A grant must identify one channel."""

from datetime import datetime
from typing import Any
from urllib.parse import urlencode

import httpx

from sparlby.domain.value_objects.platform import AccountType, Platform
from sparlby.infrastructure.platforms.connectors import (
    ConnectedIdentity,
    ConnectorError,
    HealthReport,
    ReauthRequired,
)
from sparlby.infrastructure.platforms.oauth_connectors import ClientCredentials, _call, _expiry

AUTH = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_URL = "https://oauth2.googleapis.com/token"  # noqa: S105 - a public OAuth endpoint
CHANNELS = "https://www.googleapis.com/youtube/v3/channels"
SCOPES = (
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube.readonly",
)


class YouTubeConnector:
    platform = Platform.YOUTUBE

    def __init__(
        self, client: ClientCredentials, *, transport: httpx.AsyncBaseTransport | None = None
    ) -> None:
        self._client = client
        self._transport = transport

    def authorization_url(self, *, state: str, code_challenge: str, redirect_uri: str) -> str:
        return (
            AUTH
            + "?"
            + urlencode(
                {
                    "client_id": self._client.client_id,
                    "redirect_uri": redirect_uri,
                    "response_type": "code",
                    "scope": " ".join(SCOPES),
                    "access_type": "offline",
                    "prompt": "consent select_account",
                    "state": state,
                    "code_challenge": code_challenge,
                    "code_challenge_method": "S256",
                }
            )
        )

    async def _token(self, **fields: str) -> dict[str, Any]:
        token = await _call(
            "POST",
            TOKEN_URL,
            transport=self._transport,
            data={
                "client_id": self._client.client_id,
                "client_secret": self._client.client_secret,
                **fields,
            },
        )
        if not isinstance(token.get("access_token"), str) or not token["access_token"]:
            raise ConnectorError("Google did not issue a YouTube access token.")
        granted = token.get("scope")
        if granted is not None and not set(SCOPES).issubset(str(granted).split()):
            raise ReauthRequired("Reconnect YouTube and approve both requested permissions.")
        return token

    async def exchange(
        self,
        *,
        code: str,
        code_verifier: str,
        redirect_uri: str,
    ) -> ConnectedIdentity:
        token = await self._token(
            grant_type="authorization_code",
            code=code,
            code_verifier=code_verifier,
            redirect_uri=redirect_uri,
        )
        if not token.get("refresh_token"):
            raise ReauthRequired("Reconnect YouTube to grant offline access for scheduled posts.")
        body = await _call(
            "GET",
            CHANNELS,
            transport=self._transport,
            headers={"Authorization": f"Bearer {token['access_token']}"},
            params={"part": "snippet", "mine": "true", "maxResults": 2},
        )
        items = body.get("items") or []
        if len(items) != 1 or body.get("nextPageToken") or not items[0].get("id"):
            raise ConnectorError("Select one existing YouTube channel when authorizing Sparlby.")
        channel = items[0]
        snippet = channel.get("snippet") or {}
        channel_id = str(channel["id"])
        return ConnectedIdentity(
            platform_account_id=channel_id,
            handle=snippet.get("customUrl") or channel_id,
            display_name=snippet.get("title"),
            avatar_url=((snippet.get("thumbnails") or {}).get("default") or {}).get("url"),
            account_type=AccountType.PERSONAL,
            credentials={
                "access_token": token["access_token"],
                "refresh_token": token["refresh_token"],
                "channel_id": channel_id,
            },
            granted_scopes=list(SCOPES),
            expires_at=_expiry(token.get("expires_in")),
        )

    async def refresh(self, credentials: dict[str, Any]) -> tuple[dict[str, Any], datetime | None]:
        if not credentials.get("refresh_token"):
            raise ReauthRequired("Reconnect YouTube to renew access.")
        token = await self._token(
            grant_type="refresh_token", refresh_token=credentials["refresh_token"]
        )
        return {
            **credentials,
            "access_token": token["access_token"],
            "refresh_token": token.get("refresh_token") or credentials["refresh_token"],
        }, _expiry(token.get("expires_in"))

    async def check_health(self, credentials: dict[str, Any]) -> HealthReport:
        body = await _call(
            "GET",
            CHANNELS,
            transport=self._transport,
            headers={"Authorization": f"Bearer {credentials['access_token']}"},
            params={"part": "id", "mine": "true", "maxResults": 2},
        )
        ids = [c.get("id") for c in body.get("items") or []]
        if ids != [credentials.get("channel_id")] or body.get("nextPageToken"):
            raise ReauthRequired("The grant no longer identifies the connected YouTube channel.")
        return HealthReport(token_valid=True, scopes_ok=True, rate_remaining=None)

    async def revoke(self, credentials: dict[str, Any]) -> None:
        token = credentials.get("refresh_token") or credentials.get("access_token")
        if token:
            await _call(
                "POST",
                "https://oauth2.googleapis.com/revoke",
                transport=self._transport,
                data={"token": token},
            )
