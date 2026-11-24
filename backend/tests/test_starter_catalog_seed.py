from copy import deepcopy
from pathlib import Path

import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.domains.assets.models import AssetItem, AssetScene
from app.domains.character.models import Character
from app.domains.narrative.seed_showcase import (
    load_starter_catalog,
    seed_starter_catalog,
)


@pytest.mark.asyncio
async def test_catalog_seed_is_idempotent_upgrades_by_key_and_preserves_personal_rows(
    db_session: AsyncSession,
):
    personal = Character(
        name="晏纱",
        author_id="user-1",
        character_data={"anchor": {"name": "晏纱"}},
        is_public=False,
    )
    db_session.add(personal)
    await db_session.commit()

    catalog = load_starter_catalog()
    first = await seed_starter_catalog(db_session, catalog)
    first_id = first.id
    repeated = await seed_starter_catalog(db_session, catalog)
    assert repeated.id == first_id

    upgraded = deepcopy(catalog)
    upgraded["version"] = "1.1.0"
    upgraded["characters"][0]["character_data"]["anchor"]["summary"] = "目录升级后的简介"
    upgraded["scenes"][0]["description"] = "目录升级后的场景说明"
    upgraded["items"][0]["description"] = "目录升级后的道具说明"
    await seed_starter_catalog(db_session, upgraded)

    official_character = await db_session.get(Character, first_id)
    personal_after = await db_session.get(Character, personal.id)
    scene = (
        await db_session.execute(
            select(AssetScene).where(AssetScene.catalog_key == "scene:echo-repair-shop")
        )
    ).scalar_one()
    item = (
        await db_session.execute(
            select(AssetItem).where(AssetItem.catalog_key == "item:water-damaged-cassette")
        )
    ).scalar_one()

    assert official_character is not None
    assert official_character.catalog_version == "1.1.0"
    assert official_character.character_data["anchor"]["summary"] == "目录升级后的简介"
    portrait_url = "/media/characters/yansha/neutral.png"
    assert official_character.image_path == portrait_url
    assert official_character.character_data["sprites"]["neutral"] == portrait_url
    assert official_character.character_data["sprites"]["full_body"].endswith("/full_body.png")
    assert len(official_character.character_data["sprites"]) == 9
    assert personal_after is not None
    assert personal_after.catalog_key is None
    assert personal_after.image_path is None
    assert personal_after.character_data["anchor"]["name"] == "晏纱"
    assert scene.catalog_version == "1.1.0"
    assert scene.description == "目录升级后的场景说明"
    assert len(scene.states) == 4
    assert scene.states[0]["image_path"].startswith("/media/scenes/")
    assert item.catalog_version == "1.1.0"
    assert item.description == "目录升级后的道具说明"


@pytest.mark.asyncio
async def test_catalog_key_collision_does_not_reclassify_personal_record(db_session: AsyncSession):
    catalog = load_starter_catalog()
    catalog["characters"][0]["key"] = "character:collision"
    collision = Character(
        name="用户数据",
        author_id="user-1",
        character_data={"anchor": {"name": "用户数据"}},
        is_public=False,
        catalog_key="character:collision",
    )
    db_session.add(collision)
    await db_session.commit()

    with pytest.raises(RuntimeError, match="Starter catalog key collision"):
        await seed_starter_catalog(db_session, catalog)

    unchanged = await db_session.get(Character, collision.id)
    assert unchanged is not None
    assert unchanged.author_id == "user-1"
    assert unchanged.name == "用户数据"


@pytest.mark.asyncio
async def test_official_assets_are_read_only_but_personal_assets_remain_writable(
    client: AsyncClient, db_session: AsyncSession
):
    await seed_starter_catalog(db_session)
    character = (
        await db_session.execute(
            select(Character).where(Character.catalog_key == "character:yansha")
        )
    ).scalar_one()
    scene = (
        await db_session.execute(
            select(AssetScene).where(AssetScene.catalog_key == "scene:echo-repair-shop")
        )
    ).scalar_one()
    item = (
        await db_session.execute(
            select(AssetItem).where(AssetItem.catalog_key == "item:water-damaged-cassette")
        )
    ).scalar_one()

    for response in (
        await client.put(f"/api/v1/characters/{character.id}", json={"is_public": False}),
        await client.delete(f"/api/v1/characters/{character.id}"),
        await client.put(
            f"/api/v1/editor/assets/scenes/{scene.id}", json={"name": "被改写"}
        ),
        await client.delete(f"/api/v1/editor/assets/scenes/{scene.id}"),
        await client.put(
            f"/api/v1/editor/assets/items/{item.id}", json={"name": "被改写"}
        ),
        await client.delete(f"/api/v1/editor/assets/items/{item.id}"),
    ):
        assert response.status_code == 403

    created_character = await client.post(
        "/api/v1/characters/",
        json={"character_data": {"anchor": {"name": "用户角色"}}},
    )
    assert created_character.status_code == 201
    character_id = created_character.json()["id"]
    assert (
        await client.put(
            f"/api/v1/characters/{character_id}", json={"is_public": False}
        )
    ).status_code == 200
    assert (await client.delete(f"/api/v1/characters/{character_id}")).status_code == 204

    created_item = await client.post(
        "/api/v1/editor/assets/items", json={"name": "用户道具"}
    )
    assert created_item.status_code == 201
    item_id = created_item.json()["id"]
    assert (
        await client.put(
            f"/api/v1/editor/assets/items/{item_id}", json={"name": "用户道具已改"}
        )
    ).status_code == 200
    assert (await client.delete(f"/api/v1/editor/assets/items/{item_id}")).status_code == 204

    created_scene = await client.post(
        "/api/v1/editor/assets/scenes", json={"name": "用户场景"}
    )
    assert created_scene.status_code == 201
    scene_id = created_scene.json()["id"]
    assert (
        await client.put(
            f"/api/v1/editor/assets/scenes/{scene_id}", json={"name": "用户场景已改"}
        )
    ).status_code == 200
    assert (
        await client.delete(f"/api/v1/editor/assets/scenes/{scene_id}")
    ).status_code == 204

    character_response = await client.get(f"/api/v1/characters/{character.id}")
    assert character_response.json()["catalog_key"] == "character:yansha"
    item_response = await client.get(f"/api/v1/editor/assets/items/{item.id}")
    assert item_response.json()["catalog_key"] == "item:water-damaged-cassette"
