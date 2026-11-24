"""Add official catalog identity to characters, scenes, and items.

Revision ID: 20261122_005
Revises: 20260928_004
Create Date: 2026-11-22
"""

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "20261122_005"
down_revision: Union[str, Sequence[str], None] = "20260928_004"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

TABLES = ("characters", "asset_scenes", "asset_items")


def _columns(table: str) -> set[str]:
    inspector = sa.inspect(op.get_bind())
    if table not in inspector.get_table_names():
        return set()
    return {column["name"] for column in inspector.get_columns(table)}


def _has_unique_catalog_key(table: str) -> bool:
    inspector = sa.inspect(op.get_bind())
    return any(
        constraint.get("column_names") == ["catalog_key"]
        for constraint in inspector.get_unique_constraints(table)
    ) or any(
        index.get("unique") and index.get("column_names") == ["catalog_key"]
        for index in inspector.get_indexes(table)
    )


def upgrade() -> None:
    for table in TABLES:
        columns = _columns(table)
        if not columns:
            continue
        if "catalog_key" not in columns:
            op.add_column(table, sa.Column("catalog_key", sa.String(128), nullable=True))
        if "catalog_version" not in columns:
            op.add_column(
                table,
                sa.Column("catalog_version", sa.String(32), nullable=True),
            )
        if not _has_unique_catalog_key(table):
            op.create_index(f"uq_{table}_catalog_key", table, ["catalog_key"], unique=True)


def downgrade() -> None:
    for table in TABLES:
        if not _columns(table):
            continue
        if f"uq_{table}_catalog_key" in {
            index["name"] for index in sa.inspect(op.get_bind()).get_indexes(table)
        }:
            op.drop_index(f"uq_{table}_catalog_key", table_name=table)
        columns = _columns(table)
        if "catalog_version" in columns:
            op.drop_column(table, "catalog_version")
        if "catalog_key" in columns:
            op.drop_column(table, "catalog_key")
