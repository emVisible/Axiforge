import json
from pathlib import Path

from app.domains.assets.schemas import AssetItemCreate, AssetSceneCreate
from app.domains.character.schemas import CharacterData


ROOT = Path(__file__).resolve().parents[2]
CATALOG_PATH = ROOT / "content" / "starter-catalog" / "manifest.json"


def test_starter_catalog_has_stable_entries_and_portrait():
    catalog = json.loads(CATALOG_PATH.read_text(encoding="utf-8"))

    assert catalog["version"] == "1.0.0"
    assert len(catalog["characters"]) == 1
    assert len(catalog["scenes"]) == 1
    assert len(catalog["items"]) == 3

    entries = catalog["characters"] + catalog["scenes"] + catalog["items"]
    keys = [entry["key"] for entry in entries]
    assert len(keys) == len(set(keys))
    assert all(key.startswith(("character:", "scene:", "item:")) for key in keys)

    yansha = catalog["characters"][0]
    assert yansha["name"] == "晏纱"
    CharacterData.model_validate(yansha["character_data"])
    AssetSceneCreate.model_validate(catalog["scenes"][0])
    for item in catalog["items"]:
        AssetItemCreate.model_validate(item)

    portrait = (ROOT / yansha["portrait"]).read_bytes()
    assert portrait.startswith(b"\x89PNG\r\n\x1a\n")
