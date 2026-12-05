"""All HTTP responses in these tests are fakes; nothing reaches a YouTube channel."""

import json
import uuid
from dataclasses import replace
from datetime import UTC, datetime
from typing import Any
from urllib.parse import parse_qs, urlsplit

import httpx
import pytest

from sparlby.domain.policies.content_hash import compute_content_hash
from sparlby.domain.ports.platform_adapter import (
    AuthExpired,
    MediaFile,
    PermanentError,
    PublishPayload,
)
from sparlby.domain.value_objects.youtube import YouTubeOptions, valid_description
from sparlby.infrastructure.platforms.adapters.youtube import YouTubeAdapter
from sparlby.infrastructure.platforms.oauth_connectors import ClientCredentials
from sparlby.infrastructure.platforms.youtube_connector import SCOPES, YouTubeConnector

CHANNEL_ID = "UCexample"
VIDEO_ID = " abcdefghijk ".strip()
SESSION = "https://www.googleapis.com/upload/youtube/v3/videos?upload_id=example"
CREDS = {"channel_id": CHANNEL_ID, "access_token": "fake-grant"}
OPTIONS = YouTubeOptions(
    title="My video", privacy="unlisted", made_for_kids=False, altered_or_synthetic=True
)


def payload(**overrides: Any) -> PublishPayload:
    values = dict(
        platform="youtube",
        platform_account_id=CHANNEL_ID,
        account_type="personal",
        body="Caption",
        thread_parts=None,
        hashtags=["Video"],
        link_url="https://example.com",
        link_placement="body",
        media=[MediaFile(b"ftyp-video", "video/mp4", None)],
        idempotency_key="slot-key",
        youtube_options=OPTIONS,
    )
    return PublishPayload(**{**values, **overrides})


async def test_upload_saves_session_before_sending_video() -> None:
    events = []

    async def save(location: str) -> None:
        events.append(location)

    def respond(req: httpx.Request) -> httpx.Response:
        assert req.headers["Authorization"] == "Bearer fake-grant"
        if req.method == "POST":
            assert json.loads(req.content) == {
                "snippet": {
                    "title": "My video",
                    "description": "Caption\n\n#Video\n\nhttps://example.com",
                },
                "status": {
                    "privacyStatus": "unlisted",
                    "selfDeclaredMadeForKids": False,
                    "containsSyntheticMedia": True,
                },
            }
            return httpx.Response(200, headers={"location": SESSION})
        assert events == [SESSION]
        assert req.headers["Content-Range"] == "bytes 0-9/10"
        assert req.content == b"ftyp-video"
        return httpx.Response(201, json={"id": VIDEO_ID})

    adapter = YouTubeAdapter(transport=httpx.MockTransport(respond))
    result = await adapter.publish(CREDS, payload(save_upload_session=save))
    assert result.permalink == f"https://www.youtube.com/watch?v={VIDEO_ID}"


async def test_resumes_missing_bytes_and_reconciles_final_response() -> None:
    requests = []

    async def never_save(_: str) -> None:
        pytest.fail("Retry must not initiate another upload session")

    def respond(req: httpx.Request) -> httpx.Response:
        assert req.method == "PUT"
        requests.append(req.headers["Content-Range"])
        if len(requests) <= 2:
            return httpx.Response(308, headers={"Range": "bytes=0-3"})
        return httpx.Response(200, json={"id": VIDEO_ID})

    adapter = YouTubeAdapter(transport=httpx.MockTransport(respond))
    post = payload(upload_session=SESSION, save_upload_session=never_save)
    assert await adapter.find_existing(CREDS, post, datetime.now(UTC)) is None
    assert (await adapter.publish(CREDS, post)).platform_post_id == VIDEO_ID
    result = await adapter.find_existing(CREDS, post, datetime.now(UTC))
    assert result is not None
    assert result.platform_post_id == VIDEO_ID
    assert requests == ["bytes */10", "bytes */10", "bytes 4-9/10", "bytes */10"]


async def test_rejects_untrusted_location_wrong_channel_and_expired_session() -> None:
    def respond(req: httpx.Request) -> httpx.Response:
        assert req.url.host == "www.googleapis.com"
        if req.method == "POST":
            return httpx.Response(200, headers={"location": "https://example.test/steal"})
        return httpx.Response(410)

    async def never_save(_: str) -> None:
        pytest.fail("Invalid upload session must not be saved")

    adapter = YouTubeAdapter(transport=httpx.MockTransport(respond))
    post = payload(save_upload_session=never_save)
    with pytest.raises(AuthExpired, match="intended"):
        await adapter.publish({**CREDS, "channel_id": "wrong"}, post)
    with pytest.raises(PermanentError, match="invalid upload location"):
        await adapter.publish(CREDS, post)
    with pytest.raises(PermanentError, match="YouTube Studio"):
        await adapter.publish(CREDS, replace(post, upload_session=SESSION))


def test_privacy_is_approved_and_description_uses_utf8_bytes() -> None:
    def digest(opts: YouTubeOptions) -> bytes:
        return compute_content_hash(
            platform="youtube",
            social_account_id=uuid.UUID(int=1),
            body="Video",
            thread_parts=None,
            hashtags=[],
            link_url=None,
            media=[],
            youtube_options=opts.model_dump(),
        )

    assert digest(OPTIONS) != digest(OPTIONS.model_copy(update={"privacy": "public"}))
    assert digest(OPTIONS) != digest(OPTIONS.model_copy(update={"made_for_kids": True}))
    assert valid_description("क" * 1666)
    assert not valid_description("क" * 1667)


async def test_google_oauth_connect_and_refresh() -> None:
    def respond(req: httpx.Request) -> httpx.Response:
        if req.url.path == "/token":
            data = parse_qs(req.content.decode())
            assert data["client_secret"] == ["test-secret"]
            if data["grant_type"] == ["authorization_code"]:
                assert data["code_verifier"] == ["verifier"]
                return httpx.Response(
                    200,
                    json={
                        "access_token": "first",
                        "refresh_token": "refresh",
                        "scope": " ".join(SCOPES),
                        "expires_in": 3600,
                    },
                )
            assert data["refresh_token"] == ["refresh"]
            return httpx.Response(200, json={"access_token": "second", "expires_in": 3600})
        assert req.headers["Authorization"] == "Bearer first"
        assert req.url.params["mine"] == "true"
        return httpx.Response(
            200,
            json={
                "items": [
                    {"id": CHANNEL_ID, "snippet": {"title": "Creator", "customUrl": "@creator"}}
                ]
            },
        )

    conn = YouTubeConnector(
        ClientCredentials("test-client", "test-secret"), transport=httpx.MockTransport(respond)
    )
    uri = "https://api.example.test/callback"
    params = parse_qs(
        urlsplit(
            conn.authorization_url(state="state", code_challenge="proof", redirect_uri=uri)
        ).query
    )
    assert params["access_type"] == ["offline"]
    assert params["scope"] == [" ".join(SCOPES)]
    identity = await conn.exchange(code="code", code_verifier="verifier", redirect_uri=uri)
    assert identity.platform_account_id == CHANNEL_ID
    assert identity.handle == "@creator"
    refreshed, expires_at = await conn.refresh(identity.credentials)
    assert refreshed["access_token"] == "second"
    assert refreshed["refresh_token"] == "refresh"
    assert expires_at is not None
