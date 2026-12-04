"""Alembic environment: async, runs as the owner role (never the RLS-bound app role)."""

from __future__ import annotations

import asyncio
import os

from alembic import context
from sqlalchemy.engine import Connection, make_url
from sqlalchemy.ext.asyncio import create_async_engine

from sparlby.infrastructure.db import models  # noqa: F401  (register metadata)
from sparlby.infrastructure.db.base import Base
from sparlby.infrastructure.db.roles import RESTRICTED_APP_GRANTS_SQL, configure_role

config = context.config
target_metadata = Base.metadata


def _url() -> str:
    # An explicit URL (tests) wins; otherwise the migration URL from the environment.
    url = (
        config.get_main_option("sqlalchemy.url")
        or os.environ.get("DATABASE_MIGRATION_URL")
        or os.environ.get("DATABASE_URL")
    )
    if not url:
        raise RuntimeError("Set DATABASE_MIGRATION_URL (owner role) to run migrations")
    return url


def _run(connection: Connection) -> None:
    context.configure(
        connection=connection,
        target_metadata=target_metadata,
        compare_type=True,
        transaction_per_migration=True,
    )
    with context.begin_transaction():
        context.run_migrations()


async def _run_async() -> None:
    engine = create_async_engine(_url())
    db_url = os.environ.get("DATABASE_URL")
    app_pw = (
        os.environ.get("MERA_APP_DB_PASSWORD")
        or (make_url(db_url).password if db_url else None)
        or "mera-dev-app"
    )
    if app_pw:
        async with engine.begin() as conn:
            await configure_role(conn, "mera_app", app_pw)
            # Reapply restrictions to installations previously migrated by a
            # version that granted ALL on every table.
            await conn.exec_driver_sql(RESTRICTED_APP_GRANTS_SQL)
    async with engine.connect() as conn:
        await conn.run_sync(_run)
    await engine.dispose()


if context.is_offline_mode():
    context.configure(url=_url(), target_metadata=target_metadata, literal_binds=True)
    with context.begin_transaction():
        context.run_migrations()
else:
    asyncio.run(_run_async())
