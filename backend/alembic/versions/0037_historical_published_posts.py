"""Allow imported historical posts in published_post for post-wise analytics backfill.

Revision ID: 0037
Revises: 0036
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "0037"
down_revision = "0036"
branch_labels = None
depends_on = None


def upgrade() -> None:
    for col in (
        "post_set_id",
        "scheduled_post_id",
        "post_variant_id",
        "post_version_id",
        "content_hash",
    ):
        op.alter_column("published_post", col, nullable=True)

    op.add_column("published_post", sa.Column("excerpt", sa.Text(), nullable=True))
    op.create_index(
        "ix_published_post_account_platform_post",
        "published_post",
        ["social_account_id", "platform_post_id"],
    )


def downgrade() -> None:
    op.drop_index("ix_published_post_account_platform_post", table_name="published_post")
    op.drop_column("published_post", "excerpt")
    for col in (
        "content_hash",
        "post_version_id",
        "post_variant_id",
        "scheduled_post_id",
        "post_set_id",
    ):
        op.alter_column("published_post", col, nullable=False)
