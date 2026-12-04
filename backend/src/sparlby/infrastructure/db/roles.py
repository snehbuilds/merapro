"""Provision the fixed application database roles without interpolating raw secrets."""

from typing import Literal

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncConnection

# The role must never modify migration metadata or access child audit tables
# directly. Tables may not yet exist on an empty or partially migrated database.
RESTRICTED_APP_GRANTS_SQL = """
DO $$
DECLARE
    relation text;
BEGIN
    IF to_regclass('public.alembic_version') IS NOT NULL THEN
        REVOKE ALL ON TABLE public.alembic_version FROM mera_app;
        GRANT SELECT ON TABLE public.alembic_version TO mera_app;
    END IF;
    FOREACH relation IN ARRAY ARRAY[
        'audit_log', 'mastodon_app', 'security_event', 'channel_send_log'
    ]
    LOOP
        IF to_regclass(format('public.%I', relation)) IS NOT NULL THEN
            EXECUTE format('REVOKE ALL ON TABLE public.%I FROM mera_app', relation);
            EXECUTE format('GRANT SELECT, INSERT ON TABLE public.%I TO mera_app', relation);
        END IF;
    END LOOP;
    FOR relation IN
        SELECT child.relname FROM pg_inherits i
        JOIN pg_class child ON child.oid = i.inhrelid
        JOIN pg_namespace ns ON ns.oid = child.relnamespace
        WHERE i.inhparent = to_regclass('public.audit_log') AND ns.nspname = 'public'
    LOOP
        EXECUTE format('REVOKE ALL ON TABLE public.%I FROM mera_app', relation);
    END LOOP;
END $$;
"""


RoleName = Literal["mera", "mera_app"]


async def configure_role(conn: AsyncConnection, role: RoleName, password: str) -> None:
    if role == "mera_app":
        identifier = "mera_app"
        attributes = "LOGIN NOSUPERUSER NOBYPASSRLS"
    elif role == "mera":
        identifier = "mera"
        attributes = "LOGIN SUPERUSER"
    else:
        raise ValueError("Unknown application database role")

    try:
        exists = await conn.scalar(
            text("SELECT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = :role)"),
            {"role": identifier},
        )
        quoted = await conn.scalar(
            text("SELECT pg_catalog.quote_literal(CAST(:password AS text))"),
            {"password": password},
        )
        if not isinstance(quoted, str):
            raise RuntimeError("Could not quote application role password")
        action = "ALTER" if exists else "CREATE"
        # ROLE DDL cannot bind its password. The server quoted it above; all other
        # fragments are fixed literals. Use raw DDL to avoid SQLAlchemy rebinding it.
        await conn.exec_driver_sql(
            f"{action} ROLE {identifier} WITH {attributes} PASSWORD {quoted}"
        )
    except SQLAlchemyError:
        # Do not include the failed DDL or bind parameters in logs.
        raise RuntimeError(f"Could not configure database role {identifier}") from None
