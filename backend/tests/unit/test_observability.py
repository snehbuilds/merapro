from __future__ import annotations

from sparlby.observability import redact_access_path


def test_access_log_redacts_oauth_and_webhook_credentials() -> None:
    path = (
        "/api/v1/social-accounts/oauth/facebook/callback?"
        "code=oauth-code&state=csrf-state&keep=ok"
    )
    redacted = redact_access_path(path)

    assert "oauth-code" not in redacted
    assert "csrf-state" not in redacted
    assert "code=%5BREDACTED%5D" in redacted
    assert "state=%5BREDACTED%5D" in redacted
    assert "keep=ok" in redacted


def test_access_log_keeps_paths_without_sensitive_query_parameters() -> None:
    assert redact_access_path("/healthz?verbose=1") == "/healthz?verbose=1"
