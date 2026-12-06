"""Add sound bindings to asset items.

Revision ID: 20261201_007
Revises: 20261122_006
Create Date: 2026-12-01
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "20261201_007"
down_revision: Union[str, Sequence[str], None] = "20261122_006"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _columns(table: str) -> set[str]:
    inspector = sa.inspect(op.get_bind())
    if table not in inspector.get_table_names():
        return set()
    return {column["name"] for column in inspector.get_columns(table)}


def upgrade() -> None:
    if "sound_bindings" not in _columns("asset_items"):
        op.add_column(
            "asset_items",
            sa.Column(
                "sound_bindings",
                postgresql.JSONB(astext_type=sa.Text()),
                nullable=False,
                server_default=sa.text("'{}'::jsonb"),
            ),
        )


def downgrade() -> None:
    if "sound_bindings" in _columns("asset_items"):
        op.drop_column("asset_items", "sound_bindings")
