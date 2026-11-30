"""Meta data deletion tracking and app-scoped user ID index on social_account.

Revision ID: 0036
Revises: 0035
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql as pg

revision = "0036"
down_revision = "0035"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("social_account", sa.Column("external_user_id", sa.Text(), nullable=True))
    op.create_index(
        "ix_social_account_platform_external_user_id",
        "social_account",
        ["platform", "external_user_id"],
        postgresql_where=sa.text("external_user_id IS NOT NULL"),
    )

    op.create_table(
        "meta_deletion_request",
        sa.Column("id", pg.UUID(as_uuid=True), primary_key=True),
        sa.Column("confirmation_code", sa.Text(), nullable=False, unique=True),
        sa.Column("meta_user_id_hash", sa.Text(), nullable=False),
        sa.Column("request_type", sa.Text(), nullable=False),
        sa.Column("status", sa.Text(), nullable=False, server_default="completed"),
        sa.Column("accounts_affected", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("jobs_cancelled", sa.Integer(), nullable=False, server_default="0"),
        sa.Column(
            "requested_at",
            sa.DateTime(timezone=True),
            server_default=sa.func.now(),
            nullable=False,
        ),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.CheckConstraint(
            "request_type IN ('data_deletion', 'deauthorize')",
            name="ck_meta_deletion_request_type",
        ),
        sa.CheckConstraint(
            "status IN ('processing', 'completed', 'failed')",
            name="ck_meta_deletion_request_status",
        ),
    )
    op.create_index(
        "ix_meta_deletion_request_user_hash_type",
        "meta_deletion_request",
        ["meta_user_id_hash", "request_type"],
    )


def downgrade() -> None:
    op.drop_index("ix_meta_deletion_request_user_hash_type", table_name="meta_deletion_request")
    op.drop_table("meta_deletion_request")
    op.drop_index("ix_social_account_platform_external_user_id", table_name="social_account")
    op.drop_column("social_account", "external_user_id")
