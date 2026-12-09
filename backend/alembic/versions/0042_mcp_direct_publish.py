"""Allow a workspace to authorize direct MCP publishing on individual API keys."""

import sqlalchemy as sa
from alembic import op

revision = "0042"
down_revision = "0041"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("api_key", sa.Column("mcp_direct_publish_since", sa.DateTime(timezone=True)))


def downgrade() -> None:
    op.drop_column("api_key", "mcp_direct_publish_since")
