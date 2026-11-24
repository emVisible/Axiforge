import importlib.util
from pathlib import Path

from alembic.migration import MigrationContext
from alembic.operations import Operations
from sqlalchemy import create_engine, inspect


def test_official_catalog_migration_preserves_existing_rows_and_is_idempotent() -> None:
    migration_path = (
        Path(__file__).parents[1]
        / "alembic"
        / "versions"
        / "20261122_005_official_asset_catalog.py"
    )
    spec = importlib.util.spec_from_file_location("official_catalog_migration", migration_path)
    assert spec and spec.loader
    migration = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(migration)

    engine = create_engine("sqlite://")
    with engine.begin() as connection:
        connection.exec_driver_sql("CREATE TABLE characters (id TEXT PRIMARY KEY, name TEXT)")
        connection.exec_driver_sql("CREATE TABLE asset_scenes (id TEXT PRIMARY KEY, name TEXT)")
        connection.exec_driver_sql("CREATE TABLE asset_items (id TEXT PRIMARY KEY, name TEXT)")
        for table, record_id in (
            ("characters", "character-1"),
            ("asset_scenes", "scene-1"),
            ("asset_items", "item-1"),
        ):
            connection.exec_driver_sql(
                f"INSERT INTO {table} (id, name) VALUES (?, ?)",
                (record_id, f"existing-{record_id}"),
            )

        migration.op = Operations(MigrationContext.configure(connection))
        migration.upgrade()
        migration.upgrade()

        for table, record_id in (
            ("characters", "character-1"),
            ("asset_scenes", "scene-1"),
            ("asset_items", "item-1"),
        ):
            row = connection.exec_driver_sql(
                f"SELECT id, name, catalog_key, catalog_version FROM {table} WHERE id = ?",
                (record_id,),
            ).one()
            assert row == (record_id, f"existing-{record_id}", None, None)

            indexes = inspect(connection).get_indexes(table)
            assert any(
                index["unique"] and index["column_names"] == ["catalog_key"]
                for index in indexes
            )

    engine.dispose()
