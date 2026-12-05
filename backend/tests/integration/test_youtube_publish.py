"""Exercise Sparlby's HTTP approval path and worker against an in-process YouTube fake."""

import json
import uuid
from datetime import timedelta
from urllib.parse import urlsplit

import httpx
import pytest

from sparlby.application.publishing.publisher import Publisher
from sparlby.infrastructure.platforms.adapters.youtube import YouTubeAdapter
from tests.integration.test_accounts_m3 import _connect, _setup
from tests.integration.test_approvals_m6 import _decide, _submit
from tests.integration.test_drafting_m5 import CapturingDeferrer, _app, _sets, deferrer  # noqa: F401
from tests.integration.test_identity_m2 import _h
from tests.integration.test_ingest_m4 import _sm
from tests.integration.test_media_m5 import _media
from tests.integration.test_publishing_m8 import _slots, quiet  # noqa: F401

pytestmark = pytest.mark.integration


async def test_approval_to_youtube_upload_can_recover_a_lost_final_response(
    api: httpx.AsyncClient,
    quiet: CapturingDeferrer,
) -> None:
    user, ws = await _setup(api, "youtube")
    headers = _h(user)
    account = (await _connect(api, user, ws, "youtube", handle="youtube_fixture"))["connected"]
    created = await api.post(
        _sets(ws),
        headers=headers,
        json={
            "topic": "How we plan our release checklist",
            "generate": False,
            "targets": {"social_account_ids": [account]},
        },
    )
    assert created.status_code == 201, created.text
    ps = created.json()
    base = _sets(ws, ps["id"], f"/variants/{ps['variants'][0]['id']}")
    opts = {
        "title": "A simple release checklist",
        "privacy": "private",
        "made_for_kids": False,
        "altered_or_synthetic": False,
    }
    edited = await api.post(
        f"{base}/versions",
        headers=headers,
        json={"body": "A walkthrough of our release checklist.", "youtube_options": opts},
    )
    assert edited.status_code == 201, edited.text
    initial = edited.json()["variants"][0]
    assert initial["state"] == "blocked"

    video = b"\x00\x00\x00\x18ftypmp42" + b"\x00" * 32
    asset = await api.post(
        _media(ws),
        headers=headers,
        files={"file": ("clip.mp4", video, "video/mp4")},
    )
    assert asset.status_code == 201, asset.text
    attached = await api.put(
        f"{base}/media",
        headers=headers,
        json={
            "media": [{"asset_id": asset.json()["id"]}],
            "based_on_version_id": initial["current_version"]["id"],
        },
    )
    assert attached.status_code == 200, attached.text
    current = attached.json()["variants"][0]["current_version"]
    assert current["youtube_options"] == opts
    req = await _submit(api, user, ws, ps["id"])
    assert req["variants"][0]["youtube_options"] == opts
    approved = await _decide(api, user, ws, req, "approve", None)
    assert approved.status_code == 200, approved.text

    calls = []
    session = "https://www.googleapis.com/upload/youtube/v3/videos?upload_id=test-session"

    def respond(request: httpx.Request) -> httpx.Response:
        assert urlsplit(str(request.url)).hostname == "www.googleapis.com"
        calls.append(request.method)
        if request.method == "POST":
            assert json.loads(request.content)["status"]["privacyStatus"] == "private"
            return httpx.Response(200, headers={"location": session})
        if request.content:
            assert request.content == video
            raise httpx.ReadTimeout("simulated lost response after acceptance", request=request)
        assert request.headers["Content-Range"] == f"bytes */{len(video)}"
        return httpx.Response(200, json={"id": "abcdefghijk"})

    app = _app(api)
    publisher = Publisher(
        _sm(api),
        {"youtube": YouTubeAdapter(transport=httpx.MockTransport(respond))},
        app.state.key_provider,
        app.state.object_store,
        deferrer=quiet,
        sandbox=True,
    )
    (slot,) = await _slots(api, ws, ps["id"])
    assert (
        await publisher.publish(
            uuid.UUID(ws), slot.id, now=slot.scheduled_for + timedelta(seconds=1)
        )
        == "retrying"
    )
    (retry,) = await _slots(api, ws, ps["id"])
    assert retry.platform_upload_session_ct
    assert "test-session" not in retry.platform_upload_session_ct
    assert retry.next_attempt_at is not None
    assert (
        await publisher.publish(
            uuid.UUID(ws), retry.id, now=retry.next_attempt_at + timedelta(seconds=1)
        )
        == "published"
    )
    (done,) = await _slots(api, ws, ps["id"])
    assert done.platform_upload_session_ct is None
    assert calls == ["POST", "PUT", "PUT"]
    published = await api.get(f"/api/v1/workspaces/{ws}/published-posts", headers=headers)
    assert published.json()["data"][0]["permalink"] == "https://www.youtube.com/watch?v=abcdefghijk"
