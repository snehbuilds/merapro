"""Migrations round-trip: downgrade to base and back up must apply cleanly."""

from __future__ import annotations

import psycopg
import pytest
from sqlalchemy.engine import make_url

from tests.integration.conftest import migrate

pytestmark = pytest.mark.integration


def test_downgrade_then_upgrade_is_clean(migration_postgres_urls: tuple[str, str]) -> None:
    owner_url, app_url = migration_postgres_urls
    migrate(owner_url, "upgrade", "head")
    migrate(owner_url, "downgrade", "0001")
    migrate(owner_url, "upgrade", "head")
    libpq = make_url(app_url).set(drivername="postgresql").render_as_string(hide_password=False)
    with psycopg.connect(libpq) as conn:
        assert conn.execute("SELECT current_user").fetchone() == ("mera_app",)


def test_0013_downgrade_keeps_every_audit_row(
    migration_postgres_urls: tuple[str, str],
) -> None:
    owner_url, _ = migration_postgres_urls
    migrate(owner_url, "upgrade", "0013")
    libpq = owner_url.replace("postgresql+asyncpg://", "postgresql://")
    with psycopg.connect(libpq, autocommit=True) as conn:
        conn.execute(
            "INSERT INTO audit_log (created_at, actor_type, surface, action) VALUES "
            "(date_trunc('month', now()) + interval '1 month 2 days', 'system', 'worker', "
            "'test.fold')"
        )
        before = conn.execute("SELECT count(*) FROM audit_log").fetchone()
    migrate(owner_url, "downgrade", "0012")
    with psycopg.connect(libpq, autocommit=True) as conn:
        assert conn.execute("SELECT count(*) FROM audit_log").fetchone() == before
        where = conn.execute(
            "SELECT tableoid::regclass::text FROM audit_log WHERE action = 'test.fold'"
        ).fetchone()
        assert where == ("audit_log_default",)
        partitions = conn.execute(
            "SELECT count(*) FROM pg_inherits WHERE inhparent = 'audit_log'::regclass"
        ).fetchone()
        assert partitions == (1,)
    migrate(owner_url, "upgrade", "head")
    with psycopg.connect(libpq, autocommit=True) as conn:
        # Next month now has a row in the default partition, so it is skipped, not broken.
        assert conn.execute("SELECT count(*) FROM audit_log").fetchone() == before


@pytest.mark.parametrize("current_revision", ["0038", "0039", "0040", "0041"])
def test_admin_and_youtube_upgrade_to_one_head(
    migration_postgres_urls: tuple[str, str], current_revision: str
) -> None:
    owner_url, app_url = migration_postgres_urls
    migrate(owner_url, "upgrade", current_revision)
    migrate(owner_url, "upgrade", "head")
    libpq = make_url(app_url).set(drivername="postgresql").render_as_string(hide_password=False)
    with psycopg.connect(libpq) as conn:
        assert conn.execute("SELECT version_num FROM alembic_version").fetchall() == [("0042",)]
        assert conn.execute("SELECT mcp_direct_publish_since FROM api_key LIMIT 0").fetchall() == []
        assert conn.execute("SELECT user_id FROM password_reset LIMIT 0").fetchall() == []
        assert conn.execute('SELECT suspended_at FROM "user" LIMIT 0').fetchall() == []
        assert conn.execute("SELECT youtube_options FROM post_version LIMIT 0").fetchall() == []
        assert (
            conn.execute("SELECT platform_upload_session_ct FROM scheduled_post LIMIT 0").fetchall()
            == []
        )
