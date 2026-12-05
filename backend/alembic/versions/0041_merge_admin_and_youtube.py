"""Reconcile the platform admin and YouTube migration branches.

Keep both revision identities so a database can upgrade even if one feature's
migration was already applied in isolation.
"""

from collections.abc import Sequence

revision: str = "0041"
down_revision: tuple[str, str] = ("0039", "0040")
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
