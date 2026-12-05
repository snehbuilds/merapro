"""Adapter registry (M8.1): which ``PlatformAdapter`` publishes for each platform.

Sandbox mode publishes through the fake for every platform, whatever is configured, so a
local stack never posts to a real account by accident. Outside sandbox, every platform
has its real adapter (Bluesky and Mastodon since P2-M3).
"""

from __future__ import annotations

from sparlby.config import Settings
from sparlby.domain.ports.platform_adapter import PlatformAdapter
from sparlby.domain.value_objects.platform import Platform
from sparlby.infrastructure.platforms.adapters.fake import FakePlatformAdapter


def build_adapters(settings: Settings) -> dict[str, PlatformAdapter]:
    if settings.sandbox_mode:
        return {p.value: FakePlatformAdapter(p.value) for p in Platform}
    from sparlby.infrastructure.http.safe_fetch import guarded_transport
    from sparlby.infrastructure.platforms.adapters.bluesky import BlueskyAdapter
    from sparlby.infrastructure.platforms.adapters.linkedin import LinkedInAdapter
    from sparlby.infrastructure.platforms.adapters.mastodon import MastodonAdapter
    from sparlby.infrastructure.platforms.adapters.meta import FacebookPageAdapter, InstagramAdapter
    from sparlby.infrastructure.platforms.adapters.threads import ThreadsAdapter
    from sparlby.infrastructure.platforms.adapters.x import XAdapter
    from sparlby.infrastructure.platforms.adapters.youtube import YouTubeAdapter

    guard = guarded_transport(system_trust_store=settings.http_system_trust_store)

    return {
        Platform.LINKEDIN_MEMBER.value: LinkedInAdapter(Platform.LINKEDIN_MEMBER.value),
        Platform.LINKEDIN_ORGANIZATION.value: LinkedInAdapter(Platform.LINKEDIN_ORGANIZATION.value),
        Platform.FACEBOOK.value: FacebookPageAdapter(),
        Platform.INSTAGRAM.value: InstagramAdapter(),
        Platform.THREADS.value: ThreadsAdapter(),
        Platform.X.value: XAdapter(),
        Platform.YOUTUBE.value: YouTubeAdapter(),
        # User-chosen hosts (a PDS, a Mastodon instance): the guarded transport.
        Platform.BLUESKY.value: BlueskyAdapter(transport=guard),
        Platform.MASTODON.value: MastodonAdapter(transport=guard),
    }
