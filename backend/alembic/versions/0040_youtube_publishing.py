"""Add YouTube accounts, immutable video details, and resumable upload state."""

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects.postgresql import JSONB

revision = "0040"
down_revision = "0038"
branch_labels = None
depends_on = None

_ORIGINAL = (
    "'bluesky','mastodon','linkedin_member','linkedin_organization',"
    "'x','threads','instagram','facebook'"
)
_NAME = "ck_social_account_ck_social_account_platform"


def upgrade() -> None:
    op.drop_constraint(op.f(_NAME), "social_account", type_="check")
    op.create_check_constraint(
        op.f(_NAME), "social_account", f"platform IN ({_ORIGINAL},'youtube')"
    )
    op.add_column("post_version", sa.Column("youtube_options", JSONB(none_as_null=True)))
    op.add_column("scheduled_post", sa.Column("platform_upload_session_ct", sa.Text()))


def downgrade() -> None:
    # Never silently delete an account or its publishing history.
    op.drop_constraint(op.f(_NAME), "social_account", type_="check")
    op.create_check_constraint(op.f(_NAME), "social_account", f"platform IN ({_ORIGINAL})")
    op.drop_column("scheduled_post", "platform_upload_session_ct")
    op.drop_column("post_version", "youtube_options")
