"""YouTube Data API v3 uploads. A retry always reuses the saved upload session."""

from __future__ import annotations

import re
from datetime import datetime
from typing import Any
from urllib.parse import urlsplit

import httpx
from opentelemetry.instrumentation.utils import suppress_instrumentation

from sparlby.domain.ports.platform_adapter import (
    AuthExpired,
    MetricReading,
    PermanentError,
    PublishPayload,
    PublishResult,
    RateLimited,
    TransientError,
)
from sparlby.domain.value_objects.youtube import description_for, valid_description

UPLOAD = "https://www.googleapis.com/upload/youtube/v3/videos"
CHUNK = 8 * 1024 * 1024
_TYPES = {"video/mp4", "video/quicktime"}
_RANGE = re.compile(r"bytes=0-(\d+)")
_ID = re.compile(r"[A-Za-z0-9_-]{11}")
_UNCERTAIN = (
    "YouTube no longer recognizes this upload session. Check the channel in YouTube Studio "
    "before making a new draft; the video might already exist."
)


def _session(location: str) -> str:
    uri = urlsplit(location)
    if (
        uri.scheme != "https"
        or uri.netloc not in {"www.googleapis.com", "youtube.googleapis.com"}
        or uri.path != "/upload/youtube/v3/videos"
        or not uri.query
        or uri.fragment
    ):
        raise PermanentError("YouTube returned an invalid upload location.")
    return location


def _result(resp: httpx.Response) -> PublishResult:
    try:
        data = resp.json()
        video_id = data["id"]
        if not isinstance(video_id, str) or _ID.fullmatch(video_id) is None:
            raise ValueError
    except (ValueError, TypeError, KeyError) as exc:
        raise TransientError("YouTube accepted the upload but did not return a video ID.") from exc
    return PublishResult(video_id, f"https://www.youtube.com/watch?v={video_id}")


def _offset(resp: httpx.Response, size: int) -> int:
    raw = resp.headers.get("range")
    match = _RANGE.fullmatch(raw or "")
    if raw is None:
        return 0
    if match is not None and (offset := int(match[1]) + 1) < size:
        return offset
    raise TransientError("YouTube returned an unexpected upload offset.")


class YouTubeAdapter:
    platform = "youtube"

    def __init__(self, *, transport: httpx.AsyncBaseTransport | None = None) -> None:
        self._transport = transport

    async def _call(
        self,
        method: str,
        url: str,
        credentials: dict[str, Any],
        **kwargs: Any,
    ) -> httpx.Response:
        token = credentials.get("access_token")
        if not token:
            raise AuthExpired("Reconnect the YouTube channel.", status=401)
        headers = kwargs.pop("headers", {})
        try:
            # The upload URL contains a provider session identifier. Never trace it.
            with suppress_instrumentation():
                async with httpx.AsyncClient(
                    transport=self._transport,
                    follow_redirects=False,
                    timeout=httpx.Timeout(90.0, connect=10.0),
                ) as client:
                    resp = await client.request(
                        method,
                        url,
                        headers={**headers, "Authorization": f"Bearer {token}"},
                        **kwargs,
                    )
        except httpx.HTTPError:
            raise TransientError("Connection to YouTube was interrupted.") from None
        if resp.is_success or resp.status_code == 308:
            return resp
        try:
            reasons = {e.get("reason") for e in resp.json().get("error", {}).get("errors", [])}
        except (ValueError, AttributeError, TypeError):
            reasons = set()
        if resp.status_code == 401 or reasons & {"insufficientPermissions", "authError"}:
            raise AuthExpired("Reconnect the YouTube channel.", status=resp.status_code)
        if resp.status_code == 429 or reasons & {
            "quotaExceeded",
            "rateLimitExceeded",
            "userRateLimitExceeded",
            "uploadLimitExceeded",
        }:
            delay = resp.headers.get("retry-after", "")
            raise RateLimited(
                "YouTube's upload quota or rate limit was reached.",
                retry_after=int(delay)
                if delay.isdecimal()
                else (3600 if reasons & {"quotaExceeded", "uploadLimitExceeded"} else None),
            )
        if resp.status_code >= 500 or resp.status_code == 408:
            raise TransientError("YouTube is temporarily unavailable.", status=resp.status_code)
        if method == "PUT" and resp.status_code in {404, 410}:
            raise PermanentError(_UNCERTAIN, status=resp.status_code)
        raise PermanentError(
            f"YouTube rejected the video or upload settings (HTTP {resp.status_code}).",
            status=resp.status_code,
        )

    async def _probe(self, credentials: dict[str, Any], session: str, size: int) -> httpx.Response:
        return await self._call(
            "PUT",
            _session(session),
            credentials,
            content=b"",
            headers={"Content-Length": "0", "Content-Range": f"bytes */{size}"},
        )

    async def publish(self, credentials: dict[str, Any], payload: PublishPayload) -> PublishResult:
        options = payload.youtube_options
        if options is None or payload.save_upload_session is None:
            raise PermanentError("YouTube needs approved video details and an upload state store.")
        if credentials.get("channel_id") != payload.platform_account_id:
            raise AuthExpired("Reconnect the intended YouTube channel.", status=401)
        if len(payload.media) != 1 or payload.media[0].mime_type not in _TYPES:
            raise PermanentError("YouTube needs one MP4 or MOV video.")
        media = payload.media[0]
        description = description_for(payload.body, payload.hashtags, payload.link_url)
        if not media.data or not valid_description(description):
            raise PermanentError(
                "A video is required and the YouTube description must fit 5,000 bytes."
            )
        size = len(media.data)
        offset = 0
        if payload.upload_session:
            session = _session(payload.upload_session)
            resp = await self._probe(credentials, session, size)
            if resp.is_success:
                return _result(resp)
            offset = _offset(resp, size)
        else:
            resp = await self._call(
                "POST",
                UPLOAD,
                credentials,
                params={"uploadType": "resumable", "part": "snippet,status"},
                headers={
                    "X-Upload-Content-Length": str(size),
                    "X-Upload-Content-Type": media.mime_type,
                },
                json={
                    "snippet": {"title": options.title, "description": description},
                    "status": {
                        "privacyStatus": options.privacy,
                        "selfDeclaredMadeForKids": options.made_for_kids,
                        "containsSyntheticMedia": options.altered_or_synthetic,
                    },
                },
            )
            session = _session(resp.headers.get("location", ""))
            # The DB commit happens before the first byte. A dead worker can resume after
            # uploading any chunk, including the final chunk with a lost response.
            await payload.save_upload_session(session)
        while offset < size:
            end = min(offset + CHUNK, size)
            resp = await self._call(
                "PUT",
                session,
                credentials,
                content=media.data[offset:end],
                headers={
                    "Content-Type": media.mime_type,
                    "Content-Range": f"bytes {offset}-{end - 1}/{size}",
                },
            )
            if resp.is_success:
                return _result(resp)
            next_offset = _offset(resp, size)
            if not offset < next_offset <= end:
                raise TransientError("YouTube did not confirm progress. The upload will resume.")
            offset = next_offset
        raise TransientError("YouTube did not confirm that the upload completed.")

    async def find_existing(
        self, credentials: dict[str, Any], payload: PublishPayload, since: datetime
    ) -> PublishResult | None:
        if not payload.upload_session or len(payload.media) != 1:
            return None
        if credentials.get("channel_id") != payload.platform_account_id:
            raise AuthExpired("Reconnect the intended YouTube channel.", status=401)
        resp = await self._probe(credentials, payload.upload_session, len(payload.media[0].data))
        return _result(resp) if resp.is_success else None

    async def post_metrics(
        self, credentials: dict[str, Any], platform_account_id: str, platform_post_id: str
    ) -> list[MetricReading]:
        return []

    async def account_metrics(
        self, credentials: dict[str, Any], platform_account_id: str
    ) -> list[MetricReading]:
        return []
