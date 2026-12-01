"""Make workspace slug per-account instead of globally unique.

Revision ID: 0038
Revises: 0037
"""

from __future__ import annotations

from alembic import op

revision = "0038"
down_revision = "0037"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.drop_constraint("uq_workspace_slug", "workspace", type_="unique")
    op.create_index("ix_workspace_slug", "workspace", ["slug"])


def downgrade() -> None:
    op.drop_index("ix_workspace_slug", table_name="workspace")
    op.create_unique_constraint("uq_workspace_slug", "workspace", ["slug"])
