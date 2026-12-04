"""Provision the fixed application database roles without interpolating raw secrets."""

from typing import Literal

from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.ext.asyncio import AsyncConnection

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
