"""Allow verified email recovery for lost authenticators.

Revision ID: 0043
Revises: 0042
"""

import sqlalchemy as sa
from alembic import op

revision = "0043"
down_revision = "0042"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "password_reset",
        sa.Column("purpose", sa.Text(), nullable=False, server_default="password"),
    )


def downgrade() -> None:
    op.drop_column("password_reset", "purpose")
